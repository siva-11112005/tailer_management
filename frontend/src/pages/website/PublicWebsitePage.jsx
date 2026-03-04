import { useEffect, useState } from "react";
import api from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";

const heroImage =
  "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1200&q=80";

const SERVICE_CATALOG = [
  {
    id: "custom-stitching",
    title: "Custom Stitching",
    category: "Women",
    priceFrom: "INR 750",
    turnaround: "3-5 days",
    description: "Made-to-measure blouses, salwars, kurtis and designer wear with trial fitting."
  },
  {
    id: "bridal-premium",
    title: "Bridal & Premium Wear",
    category: "Women",
    priceFrom: "INR 4500",
    turnaround: "7-12 days",
    description: "Lehenga, bridal blouse and occasion outfits with premium finishing and handwork support."
  },
  {
    id: "alterations",
    title: "Alterations",
    category: "Men & Women",
    priceFrom: "INR 250",
    turnaround: "24-48 hours",
    description: "Quick fit corrections for shirts, pants, blouses, gowns and uniforms."
  },
  {
    id: "uniform-stitching",
    title: "Uniform Stitching",
    category: "Bulk",
    priceFrom: "INR 399",
    turnaround: "3-7 days",
    description: "School, corporate and institutional uniform stitching with bulk order planning."
  },
  {
    id: "kids-ethnic",
    title: "Kids Ethnic Wear",
    category: "Kids",
    priceFrom: "INR 650",
    turnaround: "2-4 days",
    description: "Comfort-fit traditional and festive clothing for children with clean finishing."
  },
  {
    id: "mens-fit",
    title: "Men Suit & Shirt Fit",
    category: "Men",
    priceFrom: "INR 550",
    turnaround: "2-5 days",
    description: "Pant, shirt and blazer fitting, tapering, resizing and detail finishing."
  }
];

const TESTIMONIALS = [
  {
    id: "ts-1",
    name: "Priya R",
    text: "Perfect blouse fitting in first trial itself. Delivery was on time and finishing looked premium."
  },
  {
    id: "ts-2",
    name: "Arun K",
    text: "They altered my suit overnight for an event. Professional work and very polite staff."
  },
  {
    id: "ts-3",
    name: "Meena S",
    text: "Joined their beginner tailoring course and now I can stitch daily-wear dresses confidently."
  }
];

const FAQ_ITEMS = [
  {
    id: "faq-1",
    question: "How do I book an appointment?",
    answer:
      "Use the appointment form below. Choose your service, select date, and we will confirm by phone/SMS."
  },
  {
    id: "faq-2",
    question: "Do you take urgent alterations?",
    answer:
      "Yes. For urgent requests, mention it in notes and call the studio after submitting the form."
  },
  {
    id: "faq-3",
    question: "Can beginners join tailoring courses?",
    answer:
      "Yes. We provide four levels: Beginner, Intermediate, Advanced, and Expert with guided modules."
  },
  {
    id: "faq-4",
    question: "Do you support bulk uniform orders?",
    answer:
      "Yes. Share quantity and delivery timeline through contact form for a custom estimate."
  }
];

const MEASUREMENT_FIELDS = [
  { key: "chest", label: "Chest" },
  { key: "waist", label: "Waist" },
  { key: "shoulder", label: "Shoulder" },
  { key: "sleeveLength", label: "Sleeve Length" },
  { key: "pantLength", label: "Pant Length" },
  { key: "hip", label: "Hip" },
  { key: "neck", label: "Neck" }
];

const fallbackGallery = [
  {
    _id: "fallback-1",
    title: "Tailor Sample 1",
    imageUrl: "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80"
  },
  {
    _id: "fallback-2",
    title: "Tailor Sample 2",
    imageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80"
  },
  {
    _id: "fallback-3",
    title: "Tailor Sample 3",
    imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80"
  },
  {
    _id: "fallback-4",
    title: "Tailor Sample 4",
    imageUrl: "https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=900&q=80"
  }
];

const fallbackCourses = [
  {
    _id: "fallback-course-1",
    name: "Beginner Tailoring",
    level: "beginner",
    durationWeeks: 8,
    fee: 5000,
    description: "Foundation program for first-time learners with practical guidance.",
    syllabusModules: [
      "Tools and machine safety",
      "Fabric basics and measurements",
      "Straight stitch and seam finishing",
      "Simple blouse and salwar cutting"
    ]
  },
  {
    _id: "fallback-course-2",
    name: "Intermediate Tailoring",
    level: "intermediate",
    durationWeeks: 12,
    fee: 9000,
    description: "Fit correction, finishing quality, and production flow training.",
    syllabusModules: [
      "Advanced fitting adjustments",
      "Neck and sleeve variations",
      "Kidswear and kurti patterns",
      "Alteration workflow"
    ]
  },
  {
    _id: "fallback-course-3",
    name: "Advanced Tailoring",
    level: "advanced",
    durationWeeks: 16,
    fee: 14000,
    description: "Professional-level tailoring and batch-order execution.",
    syllabusModules: [
      "Designer pattern cutting",
      "Lehenga and gown construction",
      "Premium finishing",
      "Live client order project"
    ]
  },
  {
    _id: "fallback-course-4",
    name: "Expert Tailoring",
    level: "expert",
    durationWeeks: 20,
    fee: 20000,
    description: "Boutique-level mastery and business operations.",
    syllabusModules: [
      "Master drafting strategy",
      "Bridal wear specialization",
      "Pricing and billing systems",
      "Capstone collection project"
    ]
  }
];

const SECTION_LINKS = [
  { id: "about-section", label: "About" },
  { id: "services-section", label: "Services" },
  { id: "courses-section", label: "Courses" },
  { id: "gallery-section", label: "Gallery" },
  { id: "measurement-section", label: "Measurements" },
  { id: "testimonials-section", label: "Reviews" },
  { id: "appointment-section", label: "Appointment" },
  { id: "contact-section", label: "Contact" },
  { id: "faq-section", label: "FAQ" }
];

const scrollToSection = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

const PublicWebsitePage = () => {
  const { isAuthenticated, user } = useAuth();
  const canManageWebsite = isAuthenticated && (user?.role === "admin" || user?.role === "staff");
  const canManageGallery = isAuthenticated && user?.role === "admin";

  const fallbackAdminPhone = String(import.meta.env.VITE_STUDIO_PHONE || "+919000000000");
  const fallbackWhatsapp = String(import.meta.env.VITE_WHATSAPP_NUMBER || "919000000000").replace(/\D/g, "");

  const [gallery, setGallery] = useState(fallbackGallery);
  const [courses, setCourses] = useState(fallbackCourses);
  const [studioMeta, setStudioMeta] = useState({
    studioName: "StitchFlow",
    adminPhone: fallbackAdminPhone,
    whatsappNumber: fallbackWhatsapp,
    hours: "9:00 AM - 8:00 PM (Mon-Sat)",
    address: "Chennai, Tamil Nadu",
    mapEmbedUrl: "https://www.google.com/maps?q=Chennai&output=embed"
  });
  const [appointments, setAppointments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [measurementLeads, setMeasurementLeads] = useState([]);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [isSubmittingMeasurement, setIsSubmittingMeasurement] = useState(false);
  const [isSubmittingAppointment, setIsSubmittingAppointment] = useState(false);
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [isSubmittingGallery, setIsSubmittingGallery] = useState(false);

  const [appointmentForm, setAppointmentForm] = useState({
    name: "",
    phone: "",
    date: "",
    serviceType: "Custom Stitching",
    notes: ""
  });
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: ""
  });
  const [measurementForm, setMeasurementForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    label: "Blouse",
    chest: "",
    waist: "",
    shoulder: "",
    sleeveLength: "",
    pantLength: "",
    hip: "",
    neck: "",
    notes: ""
  });
  const [galleryForm, setGalleryForm] = useState({
    title: "",
    imageUrl: "",
    source: "Unsplash"
  });
  const managedGallery = gallery.filter(
    (entry) => entry?._id && !String(entry._id).startsWith("fallback-")
  );

  const loadPublicGallery = async () => {
    try {
      const { data } = await api.get("/public/gallery");
      if (Array.isArray(data) && data.length) {
        setGallery(data);
      } else {
        setGallery(fallbackGallery);
      }
    } catch (error) {
      setGallery(fallbackGallery);
    }
  };

  const loadPublicCourses = async () => {
    try {
      const { data } = await api.get("/public/courses");
      if (Array.isArray(data) && data.length) {
        setCourses(data);
      } else {
        setCourses(fallbackCourses);
      }
    } catch (error) {
      setCourses(fallbackCourses);
    }
  };

  const loadPublicMeta = async () => {
    try {
      const { data } = await api.get("/public/meta");
      setStudioMeta((prev) => ({
        ...prev,
        studioName: data?.studioName || prev.studioName,
        adminPhone: data?.adminPhone || prev.adminPhone,
        whatsappNumber: String(data?.whatsappNumber || prev.whatsappNumber).replace(/\D/g, ""),
        hours: data?.hours || prev.hours,
        address: data?.address || prev.address,
        mapEmbedUrl: data?.mapEmbedUrl || prev.mapEmbedUrl
      }));
    } catch (error) {
      // Keep fallback values
    }
  };

  const loadWebsiteData = async () => {
    if (!canManageWebsite) return;

    try {
      const [appointmentsRes, contactsRes, galleryRes, measurementsRes] = await Promise.all([
        api.get("/website/appointments"),
        api.get("/website/contacts"),
        api.get("/website/gallery"),
        api.get("/website/measurements")
      ]);

      setAppointments(appointmentsRes.data || []);
      setContacts(contactsRes.data || []);
      if (Array.isArray(galleryRes.data) && galleryRes.data.length) {
        setGallery(galleryRes.data);
      }
      setMeasurementLeads(measurementsRes.data || []);
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to load website management data."
      });
    }
  };

  useEffect(() => {
    loadPublicGallery();
    loadPublicCourses();
    loadPublicMeta();
  }, []);

  useEffect(() => {
    loadWebsiteData();
  }, [canManageWebsite]);

  const submitAppointment = async (event) => {
    event.preventDefault();
    setFeedback({ type: "", message: "" });
    setIsSubmittingAppointment(true);

    try {
      await api.post("/public/appointments", appointmentForm);
      setFeedback({ type: "success", message: "Appointment booked successfully." });
      setAppointmentForm({
        name: "",
        phone: "",
        date: "",
        serviceType: "Custom Stitching",
        notes: ""
      });
      if (canManageWebsite) await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to book appointment right now."
      });
    } finally {
      setIsSubmittingAppointment(false);
    }
  };

  const submitContact = async (event) => {
    event.preventDefault();
    setFeedback({ type: "", message: "" });
    setIsSubmittingContact(true);

    try {
      await api.post("/public/contact", contactForm);
      setFeedback({ type: "success", message: "Contact message submitted successfully." });
      setContactForm({ name: "", email: "", phone: "", message: "" });
      if (canManageWebsite) await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to submit message right now."
      });
    } finally {
      setIsSubmittingContact(false);
    }
  };

  const addGalleryImage = async (event) => {
    event.preventDefault();
    setFeedback({ type: "", message: "" });
    setIsSubmittingGallery(true);

    try {
      await api.post("/website/gallery", galleryForm);
      setGalleryForm({ title: "", imageUrl: "", source: "Unsplash" });
      await loadWebsiteData();
      setFeedback({ type: "success", message: "Gallery image added." });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to add gallery image."
      });
    } finally {
      setIsSubmittingGallery(false);
    }
  };

  const submitMeasurement = async (event) => {
    event.preventDefault();
    setFeedback({ type: "", message: "" });
    setIsSubmittingMeasurement(true);

    try {
      await api.post("/public/measurements", measurementForm);
      setMeasurementForm({
        name: "",
        phone: "",
        email: "",
        address: "",
        label: "Blouse",
        chest: "",
        waist: "",
        shoulder: "",
        sleeveLength: "",
        pantLength: "",
        hip: "",
        neck: "",
        notes: ""
      });
      setFeedback({ type: "success", message: "Measurement submitted successfully." });
      if (canManageWebsite) await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to submit measurements right now."
      });
    } finally {
      setIsSubmittingMeasurement(false);
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    try {
      await api.patch(`/website/appointments/${id}/status`, { status });
      await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to update appointment status."
      });
    }
  };

  const updateContactStatus = async (id, status) => {
    try {
      await api.patch(`/website/contacts/${id}/status`, { status });
      await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to update contact status."
      });
    }
  };

  const updateMeasurementStatus = async (id, status) => {
    try {
      await api.patch(`/website/measurements/${id}/status`, { status });
      await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to update measurement status."
      });
    }
  };

  const deleteGallery = async (id) => {
    try {
      await api.delete(`/website/gallery/${id}`);
      await loadWebsiteData();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error?.response?.data?.message || "Unable to delete gallery image."
      });
    }
  };

  const handleExploreService = (serviceTitle) => {
    setAppointmentForm((prev) => ({ ...prev, serviceType: serviceTitle }));
    scrollToSection("appointment-section");
  };

  return (
    <section className="website-page">
      <nav className="panel website-quick-nav">
        {SECTION_LINKS.map((link) => (
          <button
            key={link.id}
            className="quick-nav-btn"
            type="button"
            onClick={() => scrollToSection(link.id)}
          >
            {link.label}
          </button>
        ))}
      </nav>

      <div className="website-hero">
        <div className="website-hero-copy">
          <p className="eyebrow">Individual Men and Women Tailoring</p>
          <h1>Make Your Style Look Perfect</h1>
          <p>
            Custom stitching, premium alterations, uniform orders, and full tailoring courses in one studio.
            Fast delivery, clean finishing, and accurate fit.
          </p>
          <div className="inline-actions">
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => scrollToSection("appointment-section")}
            >
              Book Appointment
            </button>
            <button className="btn" type="button" onClick={() => scrollToSection("services-section")}>
              Explore Services
            </button>
            <a className="btn" href={`tel:${studioMeta.adminPhone}`}>
              Call Studio
            </a>
          </div>
        </div>
        <img src={heroImage} alt="Tailor mannequin with suit" />
      </div>

      {feedback.message ? (
        <article className="panel">
          <p className={feedback.type === "error" ? "error-text" : "info-text"}>{feedback.message}</p>
        </article>
      ) : null}

      <div className="website-sections">
        <article className="panel website-panel-anchor" id="about-section">
          <h3>About {studioMeta.studioName}</h3>
          <p>
            StitchFlow is a boutique tailoring and training studio focused on quality stitching, proper measurement,
            and dependable delivery. From daily wear to bridal wear, every order is handled with fitting precision.
          </p>
          <div className="highlight-grid">
            <div className="highlight-card">
              <strong>10+ Years</strong>
              <small>Tailoring experience</small>
            </div>
            <div className="highlight-card">
              <strong>2000+</strong>
              <small>Orders completed</small>
            </div>
            <div className="highlight-card">
              <strong>4 Levels</strong>
              <small>Training programs</small>
            </div>
          </div>
        </article>

        <article className="panel website-panel-anchor website-wide" id="services-section">
          <h3>Services</h3>
          <div className="service-grid">
            {SERVICE_CATALOG.map((service) => (
              <div className="service-card" key={service.id}>
                <div className="service-meta">
                  <span className="service-chip">{service.category}</span>
                  <span className="service-chip">{service.turnaround}</span>
                </div>
                <strong>{service.title}</strong>
                <small>{service.description}</small>
                <div className="inline-actions">
                  <span className="price-pill">From {service.priceFrom}</span>
                  <button className="btn" type="button" onClick={() => handleExploreService(service.title)}>
                    Book This Service
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel website-panel-anchor website-wide" id="courses-section">
          <h3>Courses</h3>
          <div className="list">
            {courses.map((course) => (
              <div className="list-row" key={course._id}>
                <div>
                  <strong>
                    {course.name} ({course.level || "beginner"}) - {course.durationWeeks || "-"} weeks - INR{" "}
                    {Number(course.fee || 0).toLocaleString("en-IN")}
                  </strong>
                  <small>{course.description || "Course details available on enquiry."}</small>
                  <ul className="flat-list">
                    {(course.syllabusModules || []).map((module, index) => (
                      <li key={`${course._id}-module-${index}`}>
                        {index + 1}. {module}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel website-panel-anchor" id="gallery-section">
          <h3>Gallery</h3>
          <div className="gallery-grid">
            {gallery.map((entry) => (
              <img src={entry.imageUrl} alt={entry.title || "Tailor work sample"} key={entry._id} loading="lazy" />
            ))}
          </div>
        </article>

        <article className="panel website-panel-anchor" id="measurement-section">
          <h3>Online Measurement Form</h3>
          <form className="form-grid compact" onSubmit={submitMeasurement}>
            <label>
              Name
              <input
                required
                value={measurementForm.name}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>
            <label>
              Phone
              <input
                required
                value={measurementForm.phone}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={measurementForm.email}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </label>
            <label>
              Address
              <input
                value={measurementForm.address}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, address: event.target.value }))}
              />
            </label>
            <label>
              Dress Label
              <select
                value={measurementForm.label}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, label: event.target.value }))}
              >
                <option value="Blouse">Blouse</option>
                <option value="Salwar">Salwar</option>
                <option value="Kurti">Kurti</option>
                <option value="Pant">Pant</option>
                <option value="Shirt">Shirt</option>
                <option value="Custom">Custom</option>
              </select>
            </label>
            {MEASUREMENT_FIELDS.map((field) => (
              <label key={`public-measure-${field.key}`}>
                {field.label}
                <input
                  type="number"
                  value={measurementForm[field.key]}
                  onChange={(event) =>
                    setMeasurementForm((prev) => ({ ...prev, [field.key]: event.target.value }))
                  }
                />
              </label>
            ))}
            <label>
              Notes
              <textarea
                rows={2}
                value={measurementForm.notes}
                onChange={(event) => setMeasurementForm((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={isSubmittingMeasurement}>
              {isSubmittingMeasurement ? "Submitting..." : "Submit Measurement"}
            </button>
          </form>
        </article>

        <article className="panel website-panel-anchor" id="testimonials-section">
          <h3>Customer Stories</h3>
          <div className="testimonial-grid">
            {TESTIMONIALS.map((item) => (
              <div className="testimonial-card" key={item.id}>
                <p>{item.text}</p>
                <strong>{item.name}</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="panel website-panel-anchor website-wide" id="appointment-section">
          <h3>Online Appointment Booking</h3>
          <form className="form-grid compact" id="appointment-form" onSubmit={submitAppointment}>
            <label>
              Name
              <input
                required
                placeholder="Enter full name"
                value={appointmentForm.name}
                onChange={(event) => setAppointmentForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>
            <label>
              Phone
              <input
                required
                placeholder="Enter mobile number"
                value={appointmentForm.phone}
                onChange={(event) => setAppointmentForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <label>
              Date
              <input
                required
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={appointmentForm.date}
                onChange={(event) => setAppointmentForm((prev) => ({ ...prev, date: event.target.value }))}
              />
            </label>
            <label>
              Service Type
              <select
                value={appointmentForm.serviceType}
                onChange={(event) =>
                  setAppointmentForm((prev) => ({ ...prev, serviceType: event.target.value }))
                }
              >
                {SERVICE_CATALOG.map((service) => (
                  <option key={service.id} value={service.title}>
                    {service.title}
                  </option>
                ))}
                <option value="Course Enquiry">Course Enquiry</option>
              </select>
            </label>
            <label>
              Notes
              <textarea
                rows={3}
                value={appointmentForm.notes}
                onChange={(event) => setAppointmentForm((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={isSubmittingAppointment}>
              {isSubmittingAppointment ? "Booking..." : "Book Slot"}
            </button>
          </form>
        </article>

        <article className="panel website-panel-anchor website-wide" id="contact-section">
          <h3>Contact</h3>
          <div className="contact-grid">
            <form className="form-grid compact" onSubmit={submitContact}>
              <label>
                Name
                <input
                  required
                  value={contactForm.name}
                  onChange={(event) => setContactForm((prev) => ({ ...prev, name: event.target.value }))}
                />
              </label>
              <label>
                Email
                <input
                  required
                  type="email"
                  value={contactForm.email}
                  onChange={(event) => setContactForm((prev) => ({ ...prev, email: event.target.value }))}
                />
              </label>
              <label>
                Phone
                <input
                  value={contactForm.phone}
                  onChange={(event) => setContactForm((prev) => ({ ...prev, phone: event.target.value }))}
                />
              </label>
              <label>
                Message
                <textarea
                  rows={3}
                  required
                  value={contactForm.message}
                  onChange={(event) => setContactForm((prev) => ({ ...prev, message: event.target.value }))}
                />
              </label>
              <button className="btn" type="submit" disabled={isSubmittingContact}>
                {isSubmittingContact ? "Sending..." : "Send Message"}
              </button>
            </form>

            <div className="contact-meta">
              <p>
                <strong>Studio Phone:</strong> {studioMeta.adminPhone}
              </p>
              <p>
                <strong>WhatsApp:</strong> +{studioMeta.whatsappNumber || "919000000000"}
              </p>
              <p>
                <strong>Hours:</strong> {studioMeta.hours}
              </p>
              <p>
                <strong>Address:</strong> {studioMeta.address}
              </p>
              <div className="map-wrap">
                <iframe
                  title="Google Map"
                  src={studioMeta.mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </article>

        <article className="panel website-panel-anchor website-wide" id="faq-section">
          <h3>Frequently Asked Questions</h3>
          <div className="faq-list">
            {FAQ_ITEMS.map((item) => (
              <details key={item.id} className="faq-item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </article>
      </div>

      {canManageWebsite ? (
        <div className="card-grid two-col">
          <article className="panel">
            <h3>Appointment Leads</h3>
            <div className="list">
              {appointments.map((row) => (
                <div className="list-row" key={row._id}>
                  <div>
                    <strong>{row.name}</strong>
                    <small>
                      {row.phone} | {new Date(row.date).toLocaleDateString()} | {row.serviceType}
                    </small>
                  </div>
                  <select
                    value={row.status}
                    onChange={(event) => updateAppointmentStatus(row._id, event.target.value)}
                  >
                    <option value="new">new</option>
                    <option value="confirmed">confirmed</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
              ))}
              {!appointments.length ? <p className="muted">No appointments yet.</p> : null}
            </div>
          </article>

          <article className="panel">
            <h3>Contact Leads</h3>
            <div className="list">
              {contacts.map((row) => (
                <div className="list-row" key={row._id}>
                  <div>
                    <strong>{row.name}</strong>
                    <small>
                      {row.email} | {row.phone || "-"}
                    </small>
                  </div>
                  <select value={row.status} onChange={(event) => updateContactStatus(row._id, event.target.value)}>
                    <option value="new">new</option>
                    <option value="replied">replied</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              ))}
              {!contacts.length ? <p className="muted">No contact messages yet.</p> : null}
            </div>
          </article>

          <article className="panel">
            <h3>Online Measurement Leads</h3>
            <div className="list">
              {measurementLeads.map((row) => (
                <div className="list-row" key={row._id}>
                  <div>
                    <strong>{row.submittedName || row.customer?.name || "Customer"}</strong>
                    <small>
                      {row.submittedPhone || row.customer?.phone || "-"} | {row.label || "Measurement"}
                    </small>
                    <small>
                      Chest {row.chest ?? "-"} | Waist {row.waist ?? "-"} | Shoulder {row.shoulder ?? "-"}
                    </small>
                  </div>
                  <select
                    value={row.status || "new"}
                    onChange={(event) => updateMeasurementStatus(row._id, event.target.value)}
                  >
                    <option value="new">new</option>
                    <option value="in_progress">in progress</option>
                    <option value="completed">completed</option>
                  </select>
                </div>
              ))}
              {!measurementLeads.length ? <p className="muted">No online measurements yet.</p> : null}
            </div>
          </article>
        </div>
      ) : null}

      {canManageGallery ? (
        <article className="panel">
          <h3>Gallery Management (Admin)</h3>
          <form className="form-grid compact" onSubmit={addGalleryImage}>
            <label>
              Title
              <input
                required
                value={galleryForm.title}
                onChange={(event) => setGalleryForm((prev) => ({ ...prev, title: event.target.value }))}
              />
            </label>
            <label>
              Image URL (online/free)
              <input
                required
                type="url"
                value={galleryForm.imageUrl}
                onChange={(event) => setGalleryForm((prev) => ({ ...prev, imageUrl: event.target.value }))}
              />
            </label>
            <label>
              Source
              <input
                value={galleryForm.source}
                onChange={(event) => setGalleryForm((prev) => ({ ...prev, source: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={isSubmittingGallery}>
              {isSubmittingGallery ? "Adding..." : "Add Gallery Image"}
            </button>
          </form>
          <div className="list">
            {managedGallery.map((entry) => (
              <div className="list-row" key={entry._id}>
                <strong>{entry.title}</strong>
                <button className="btn btn-danger" type="button" onClick={() => deleteGallery(entry._id)}>
                  Delete
                </button>
              </div>
            ))}
            {!managedGallery.length ? (
              <p className="muted">No saved gallery images yet. Add your first image above.</p>
            ) : null}
          </div>
        </article>
      ) : null}

      <a
        className="whatsapp-float"
        href={`https://wa.me/${studioMeta.whatsappNumber || "919000000000"}`}
        target="_blank"
        rel="noreferrer"
      >
        WhatsApp
      </a>
    </section>
  );
};

export default PublicWebsitePage;
