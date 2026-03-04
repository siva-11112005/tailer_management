import { Agent, fetch } from "undici";

const DEFAULT_SMS_GATEWAY_BASE_URL = "https://api.sms-gate.app/3rdparty/v1";

const toQueryString = (params) =>
  Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

const parseResponseBody = async (response) => {
  const responseText = await response.text();
  try {
    return JSON.parse(responseText);
  } catch (error) {
    return responseText;
  }
};

const normalizePhone = (phone) => {
  const normalized = String(phone || "").replace(/\s+/g, "").trim();
  if (!normalized) {
    return normalized;
  }
  if (normalized.startsWith("+")) {
    return normalized;
  }
  if (normalized.startsWith("91")) {
    return `+${normalized}`;
  }
  return normalized;
};

class SMSGatewayService {
  constructor() {
    this.username = process.env.SMS_GATEWAY_USERNAME || "";
    this.password = process.env.SMS_GATEWAY_PASSWORD || "";
    this.baseURL = process.env.SMS_GATEWAY_BASE_URL || DEFAULT_SMS_GATEWAY_BASE_URL;

    this.legacyGatewayConfig = {
      url: process.env.SMS_GATEWAY_APP_URL || "",
      method: (process.env.SMS_GATEWAY_APP_METHOD || "POST").toUpperCase(),
      apiKey: process.env.SMS_GATEWAY_APP_API_KEY || "",
      deviceId: process.env.SMS_GATEWAY_APP_DEVICE_ID || "",
      timeoutMs: Number(process.env.SMS_GATEWAY_APP_TIMEOUT_MS || 15000)
    };

    this.dispatcher = new Agent({
      connect: {
        rejectUnauthorized: process.env.NODE_ENV === "production"
      }
    });
  }

  get smsEnabled() {
    return process.env.ENABLE_SMS === "true";
  }

  canUsePrimaryGateway() {
    return Boolean(this.username && this.password);
  }

  canUseLegacyGateway() {
    return Boolean(this.legacyGatewayConfig.url);
  }

  async sendSMS(phone, message) {
    if (!phone) {
      throw new Error("Recipient phone number is required for SMS.");
    }

    if (!this.smsEnabled) {
      return {
        sent: false,
        success: false,
        provider: "none",
        message: "SMS sending is disabled. Set ENABLE_SMS=true to enable SMS."
      };
    }

    const formattedPhone = normalizePhone(phone);

    if (this.canUsePrimaryGateway()) {
      return this.sendViaSmsGateway(formattedPhone, message);
    }

    if (this.canUseLegacyGateway()) {
      return this.sendViaLegacyGateway(formattedPhone, message);
    }

    return {
      sent: false,
      success: false,
      provider: "none",
      message:
        "No SMS provider is configured. Configure SMS_GATEWAY_USERNAME/SMS_GATEWAY_PASSWORD or SMS_GATEWAY_APP_URL."
    };
  }

  async sendViaSmsGateway(phone, message) {
    try {
      const authString = Buffer.from(`${this.username}:${this.password}`).toString("base64");
      const endpoint = `${this.baseURL.replace(/\/+$/, "")}/messages`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Basic ${authString}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          textMessage: { text: message },
          phoneNumbers: [phone]
        }),
        dispatcher: this.dispatcher
      });

      const responseBody = await parseResponseBody(response);
      const accepted = response.ok && (responseBody?.success === true || response.status === 200 || response.status === 201);

      if (!accepted) {
        return {
          sent: false,
          success: false,
          provider: "sms-gateway",
          message: "SMS gateway request failed.",
          statusCode: response.status,
          response: responseBody
        };
      }

      return {
        sent: true,
        success: true,
        provider: "sms-gateway",
        response: responseBody
      };
    } catch (error) {
      return {
        sent: false,
        success: false,
        provider: "sms-gateway",
        message: error.message,
        fallbackToEmail: true
      };
    }
  }

  async sendViaLegacyGateway(phone, message) {
    const payload = {
      phone,
      message,
      deviceId: this.legacyGatewayConfig.deviceId
    };

    const controller = new AbortController();
    const timeoutRef = setTimeout(() => controller.abort(), this.legacyGatewayConfig.timeoutMs);

    try {
      let response;
      if (this.legacyGatewayConfig.method === "GET") {
        const joinChar = this.legacyGatewayConfig.url.includes("?") ? "&" : "?";
        const fullUrl = `${this.legacyGatewayConfig.url}${joinChar}${toQueryString(payload)}`;
        response = await fetch(fullUrl, {
          method: "GET",
          headers: this.legacyGatewayConfig.apiKey ? { "x-api-key": this.legacyGatewayConfig.apiKey } : undefined,
          signal: controller.signal,
          dispatcher: this.dispatcher
        });
      } else {
        response = await fetch(this.legacyGatewayConfig.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(this.legacyGatewayConfig.apiKey ? { "x-api-key": this.legacyGatewayConfig.apiKey } : {})
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
          dispatcher: this.dispatcher
        });
      }

      const responseBody = await parseResponseBody(response);

      if (!response.ok) {
        return {
          sent: false,
          success: false,
          provider: "sms-gateway-app",
          message: "SMS gateway app request failed.",
          statusCode: response.status,
          response: responseBody
        };
      }

      return {
        sent: true,
        success: true,
        provider: "sms-gateway-app",
        response: responseBody
      };
    } catch (error) {
      return {
        sent: false,
        success: false,
        provider: "sms-gateway-app",
        message: error.message
      };
    } finally {
      clearTimeout(timeoutRef);
    }
  }

  async sendOTP(phone, otp) {
    const brand = process.env.SMS_BRAND_NAME || "StitchFlow";
    const message = `Your OTP for ${brand} is: ${otp}. Valid for 5 minutes. Do not share this code.`;
    return this.sendSMS(phone, message);
  }

  async sendBookingConfirmation(phone, date, time) {
    const brand = process.env.SMS_BRAND_NAME || "StitchFlow";
    const adminPhone = process.env.ADMIN_PHONE || "N/A";
    const message = `Appointment confirmed at ${brand} on ${date} at ${time}. Contact: ${adminPhone}`;
    return this.sendSMS(phone, message);
  }

  async sendCancellationNotice(phone) {
    const brand = process.env.SMS_BRAND_NAME || "StitchFlow";
    const adminPhone = process.env.ADMIN_PHONE || "N/A";
    const message = `Your appointment at ${brand} has been cancelled. Contact: ${adminPhone}`;
    return this.sendSMS(phone, message);
  }
}

const smsGatewayService = new SMSGatewayService();

export const sendSms = async ({ to, message }) => smsGatewayService.sendSMS(to, message);
export const sendOtp = async ({ to, otp }) => smsGatewayService.sendOTP(to, otp);
export const sendBookingConfirmation = async ({ to, date, time }) =>
  smsGatewayService.sendBookingConfirmation(to, date, time);
export const sendCancellationNotice = async ({ to }) => smsGatewayService.sendCancellationNotice(to);

export default smsGatewayService;
