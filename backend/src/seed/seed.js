import dotenv from "dotenv";
import { connectDB } from "../config/db.js";
import Course from "../models/course.model.js";
import User from "../models/user.model.js";
import GalleryImage from "../models/galleryImage.model.js";
import { ROLES } from "../utils/constants.js";

dotenv.config();

const seed = async () => {
  try {
    await connectDB();

    const ownerEmail = (
      process.env.OWNER_ADMIN_EMAIL || "sivasakthivelpalanisamy11@gmail.com"
    ).toLowerCase();
    const ownerPassword = process.env.OWNER_ADMIN_PASSWORD || "Admin@123";

    const existingOwner = await User.findOne({ email: ownerEmail });
    let adminId = existingOwner?._id;
    if (!existingOwner) {
      const admin = await User.create({
        name: "Main Admin",
        email: ownerEmail,
        password: ownerPassword,
        role: ROLES.ADMIN
      });
      adminId = admin._id;
      // eslint-disable-next-line no-console
      console.log(`Owner admin created: ${ownerEmail}`);
    } else {
      let changed = false;
      if (existingOwner.role !== ROLES.ADMIN) {
        existingOwner.role = ROLES.ADMIN;
        changed = true;
      }
      if (!existingOwner.isActive) {
        existingOwner.isActive = true;
        changed = true;
      }
      if (existingOwner.assignedModules?.length) {
        existingOwner.assignedModules = [];
        changed = true;
      }
      if (changed) {
        await existingOwner.save();
      }
    }

    const defaultCourses = [
      {
        name: "Beginner Tailoring",
        level: "beginner",
        durationWeeks: 8,
        fee: 5000,
        description: "Foundation program for first-time learners with step-by-step practical guidance.",
        syllabusModules: [
          "Introduction to tools and machine safety",
          "Fabric basics and measurement essentials",
          "Straight stitch, hemming, and seam finishing",
          "Simple blouse and basic salwar cutting",
          "Daily practice assignments and correction sessions"
        ]
      },
      {
        name: "Intermediate Tailoring",
        level: "intermediate",
        durationWeeks: 12,
        fee: 9000,
        description: "Skill-building program focused on fit, finishing quality, and faster production flow.",
        syllabusModules: [
          "Advanced measurement and fitting adjustments",
          "Dart, neck, and sleeve variations",
          "Churidar, kurti, and kidswear patterns",
          "Alterations and repair techniques",
          "Customer handling and trial workflow"
        ]
      },
      {
        name: "Advanced Tailoring",
        level: "advanced",
        durationWeeks: 16,
        fee: 14000,
        description: "Production-level tailoring with design precision and order management practices.",
        syllabusModules: [
          "Complex blouse and designer pattern cutting",
          "Lehenga, gown, and layered construction",
          "Custom fit correction and premium finishing",
          "Batch order planning and quality checklist",
          "Live project: complete client order execution"
        ]
      },
      {
        name: "Expert Tailoring",
        level: "expert",
        durationWeeks: 20,
        fee: 20000,
        description: "Professional expert track for boutique-level mastery and team mentoring capability.",
        syllabusModules: [
          "Master drafting and custom design strategy",
          "Aari and embellishment integration",
          "Bridal and occasion wear specialization",
          "Business pricing, billing, and customer retention",
          "Capstone: full collection creation and presentation"
        ]
      }
    ];

    for (const course of defaultCourses) {
      const exists = await Course.findOne({ name: course.name });
      if (!exists) {
        await Course.create(course);
      } else {
        Object.assign(exists, course, { active: true });
        await exists.save();
      }
    }

    const gallerySeed = [
      {
        title: "Custom Tailor Sample 1",
        imageUrl:
          "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80"
      },
      {
        title: "Custom Tailor Sample 2",
        imageUrl:
          "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80"
      },
      {
        title: "Custom Tailor Sample 3",
        imageUrl:
          "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80"
      }
    ];

    for (const item of gallerySeed) {
      const exists = await GalleryImage.findOne({ imageUrl: item.imageUrl });
      if (!exists) {
        await GalleryImage.create({ ...item, uploadedBy: adminId });
      }
    }

    // eslint-disable-next-line no-console
    console.log("Seed completed.");
    process.exit(0);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  }
};

seed();
