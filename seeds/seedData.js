import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Doctor from "../models/Doctor.model.js";
import Clinic from "../models/Clinic.model.js";
import Service from "../models/Services.model.js";
import User from "../models/User.model.js";
import Rating from "../models/Rating.model.js";
import { DB_NAME } from "../constants.js";
import dotenv from "dotenv";

dotenv.config();

const baseUri = (process.env.MONGODB_URI || "mongodb+srv://negitushar81_db_user:1ipCDGAUUlihjaSp@cluster0.1ela4go.mongodb.net").trim();
const MONGODB_URI = baseUri.includes(`/${DB_NAME}`) ? baseUri : `${baseUri.replace(/\/$/, '')}/${DB_NAME}`;

const standardWeekSchedule = [
  { name: "Monday", openingTime: "09:00", closingTime: "18:00", status: "open" },
  { name: "Tuesday", openingTime: "09:00", closingTime: "18:00", status: "open" },
  { name: "Wednesday", openingTime: "09:00", closingTime: "18:00", status: "open" },
  { name: "Thursday", openingTime: "09:00", closingTime: "18:00", status: "open" },
  { name: "Friday", openingTime: "09:00", closingTime: "18:00", status: "open" },
  { name: "Saturday", openingTime: "10:00", closingTime: "16:00", status: "open" },
  { name: "Sunday", openingTime: "", closingTime: "", status: "closed" },
];

const sampleUsers = [
  {
    name: "Amanpreet Singh",
    email: "amanpreet.singh@example.com",
    mobile: "9876543210",
    gender: "male",
    bloodGroup: "O+",
    city: "Chandigarh",
    state: "Chandigarh",
    country: "India",
    pincode: "160035",
    password: "Password@123",
    isVerified: true,
    status: true,
  },
  {
    name: "Gurleen Kaur",
    email: "gurleen.kaur@example.com",
    mobile: "9876543211",
    gender: "female",
    bloodGroup: "A+",
    city: "Panchkula",
    state: "Haryana",
    country: "India",
    pincode: "134116",
    password: "Password@123",
    isVerified: true,
    status: true,
  },
  {
    name: "Rohit Sharma",
    email: "rohit.sharma@example.com",
    mobile: "9876543212",
    gender: "male",
    bloodGroup: "B+",
    city: "Chandigarh",
    state: "Chandigarh",
    country: "India",
    pincode: "160017",
    password: "Password@123",
    isVerified: true,
    status: true,
  },
  {
    name: "Neetu Aggarwal",
    email: "neetu.aggarwal@example.com",
    mobile: "9876543213",
    gender: "female",
    bloodGroup: "AB+",
    city: "Panchkula",
    state: "Haryana",
    country: "India",
    pincode: "134109",
    password: "Password@123",
    isVerified: true,
    status: true,
  },
  {
    name: "Jaswinder Sandhu",
    email: "jaswinder.sandhu@example.com",
    mobile: "9876543214",
    gender: "male",
    bloodGroup: "O+",
    city: "Chandigarh",
    state: "Chandigarh",
    country: "India",
    pincode: "160022",
    password: "Password@123",
    isVerified: true,
    status: true,
  },
];

const doctorsData = [
  {
    doctor: {
      name: "Simran Kaur",
      email: "dr.simran.kaur@cliniccare.com",
      mobile: "9814123450",
      password: "DoctorPassword@123",
      degree: "MBBS, MD (General Medicine), DM (Cardiology), FACC",
      licenseNumber: "PMC-CHD-482910",
      gender: "female",
      applicationStatus: "completed",
      adminMessage: "Approved and verified specialist.",
      dob: new Date("1986-04-12"),
      specialization: "Cardiologist & Heart Specialist",
      status: true,
      isVerified: true,
      profileUrl: "/images/doctors/dr_simran_kaur.jpg",
      signatureUrl: "/images/documents/signature_sample.jpg",
      licenseUrl: "/images/documents/license_sample.jpg",
      degreeUrl: "/images/documents/degree_sample.jpg",
      experience: 14,
      highlights: [
        "Senior Consultant Cardiologist, Ex-PGIMER Chandigarh",
        "Over 6,500+ Successful Non-invasive Cardiac Evaluations",
        "Fellow of the American College of Cardiology (FACC)",
        "Specialist in Preventive Cardiology, Hypertension & Lipid Disorders",
      ],
      hobbies: ["Classical Indian Music", "Morning Walks at Sukhna Lake", "Medical Research"],
      likes: "Preventive healthcare, heart-healthy nutrition, yoga",
      newAccountState: false,
    },
    clinic: {
      name: "Tricity Heart & Vascular Institute",
      address: "SCO 142-143, Inner Market, Sector 35-C",
      contactNumber: "+91 172 260 4589",
      lat: 30.7258,
      long: 76.7646,
      city: "Chandigarh",
      state: "Chandigarh",
      country: "India",
      fullAddress: {
        building: "SCO 142-143",
        floor: "Ground & 1st Floor",
        market: "Inner Market",
        sector: "Sector 35-C",
        city: "Chandigarh",
        state: "Chandigarh",
        pincode: "160035",
      },
      day: standardWeekSchedule,
      clinicPhotos: [
        "/images/clinics/exterior.jpg",
        "/images/clinics/reception.jpg",
        "/images/clinics/exam_room.jpg",
      ],
      workPhotos: [
        "/images/clinics/procedure_room.jpg",
        "/images/clinics/exam_room.jpg",
      ],
    },
    services: [
      {
        treatmentName: "Cardiology Consultation & Digital ECG",
        description: "Comprehensive cardiac assessment including digital 12-lead ECG, blood pressure evaluation, and custom preventive heart health strategy.",
        fees: 1500,
        duration: 30,
        limit: 15,
        specialty: "Cardiology",
      },
      {
        treatmentName: "Echocardiogram (2D Echo) Analysis",
        description: "High-resolution Doppler ultrasound imaging of heart chambers, valves, and cardiac blood flow dynamics with instant diagnostic report.",
        fees: 2500,
        duration: 45,
        limit: 10,
        specialty: "Cardiology",
      },
      {
        treatmentName: "Hypertension & Lipid Risk Optimization",
        description: "Tailored clinical management plan for high blood pressure, cholesterol imbalance, and coronary risk reduction.",
        fees: 1200,
        duration: 30,
        limit: 20,
        specialty: "Cardiology",
      },
    ],
    reviews: [
      {
        rating: 5,
        comment: "Dr. Simran Kaur is the most attentive cardiologist in Chandigarh. She explained my heart ECG reports thoroughly and helped normalize my blood pressure.",
        date: "14th Aug, 2026",
      },
      {
        rating: 4.8,
        comment: "Excellent clinic setup in Sector 35. State-of-the-art 2D Echo machine and very courteous staff.",
        date: "10th Aug, 2026",
      },
    ],
  },
  {
    doctor: {
      name: "Arjun Malhotra",
      email: "dr.arjun.malhotra@cliniccare.com",
      mobile: "9814123451",
      password: "DoctorPassword@123",
      degree: "MBBS, MD (Dermatology, Venereology & Leprosy), FAAD",
      licenseNumber: "DMC-CHD-671239",
      gender: "male",
      applicationStatus: "completed",
      adminMessage: "Approved and verified dermatologist.",
      dob: new Date("1989-08-25"),
      specialization: "Dermatologist & Cosmetologist",
      status: true,
      isVerified: true,
      profileUrl: "/images/doctors/dr_arjun_malhotra.jpg",
      signatureUrl: "/images/documents/signature_sample.jpg",
      licenseUrl: "/images/documents/license_sample.jpg",
      degreeUrl: "/images/documents/degree_sample.jpg",
      experience: 10,
      highlights: [
        "International Fellow, American Academy of Dermatology (FAAD)",
        "Pioneer in Advanced US-FDA Approved Laser Aesthetics & Scar Resurfacing",
        "Over 9,000+ happy dermatology & trichology patients across Tricity",
        "Specialized in customized clinical anti-acne & anti-aging formulations",
      ],
      hobbies: ["Landscape Photography", "Badminton at Sector 42 Sports Complex", "Culinary Arts"],
      likes: "Modern aesthetic dermatology, clinical skincare science",
      newAccountState: false,
    },
    clinic: {
      name: "Aura Skin & Aesthetic Laser Clinic",
      address: "SCO 88-89, Bridge Market, Sector 17-D",
      contactNumber: "+91 172 270 8890",
      lat: 30.7398,
      long: 76.7827,
      city: "Chandigarh",
      state: "Chandigarh",
      country: "India",
      fullAddress: {
        building: "SCO 88-89",
        floor: "1st Floor",
        market: "Bridge Market",
        sector: "Sector 17-D",
        city: "Chandigarh",
        state: "Chandigarh",
        pincode: "160017",
      },
      day: standardWeekSchedule,
      clinicPhotos: [
        "/images/clinics/exterior.jpg",
        "/images/clinics/reception.jpg",
        "/images/clinics/exam_room.jpg",
      ],
      workPhotos: [
        "/images/clinics/procedure_room.jpg",
        "/images/clinics/exam_room.jpg",
      ],
    },
    services: [
      {
        treatmentName: "Acne & Scar Fractional Laser Resurfacing",
        description: "Targeted fractional laser therapy designed to diminish stubborn acne scars, tighten pores, and rejuvenate facial skin texture.",
        fees: 2800,
        duration: 45,
        limit: 12,
        specialty: "Dermatology",
      },
      {
        treatmentName: "Hair Loss & Scalp GFC / PRP Therapy",
        description: "Growth factor concentrate scalp micro-infusions combined with active serums for accelerated hair follicle revitalization.",
        fees: 3500,
        duration: 60,
        limit: 8,
        specialty: "Dermatology",
      },
      {
        treatmentName: "Clinical Skin Allergy & Eczema Consultation",
        description: "In-depth diagnostic patch testing and individualized topical and systemic medical regimen for chronic skin conditions.",
        fees: 1100,
        duration: 30,
        limit: 18,
        specialty: "Dermatology",
      },
    ],
    reviews: [
      {
        rating: 4.9,
        comment: "Dr. Arjun's treatment for my persistent acne cleared my skin within 6 weeks! The clinic in Sector 17 is spotless and modern.",
        date: "12th Aug, 2026",
      },
      {
        rating: 5,
        comment: "Extremely skilled and gentle doctor. The PRP sessions gave visible hair density improvements without any side effects.",
        date: "05th Aug, 2026",
      },
    ],
  },
  {
    doctor: {
      name: "Priya Sharma",
      email: "dr.priya.sharma@cliniccare.com",
      mobile: "9814123452",
      password: "DoctorPassword@123",
      degree: "MBBS, DCH, MD (Pediatrics, AIIMS New Delhi)",
      licenseNumber: "HMC-PKL-441829",
      gender: "female",
      applicationStatus: "completed",
      adminMessage: "Approved and verified pediatrician.",
      dob: new Date("1987-11-19"),
      specialization: "Pediatrician & Child Specialist",
      status: true,
      isVerified: true,
      profileUrl: "/images/doctors/dr_priya_sharma.jpg",
      signatureUrl: "/images/documents/signature_sample.jpg",
      licenseUrl: "/images/documents/license_sample.jpg",
      degreeUrl: "/images/documents/degree_sample.jpg",
      experience: 12,
      highlights: [
        "Certified Pediatric Advanced Life Support (PALS) Specialist",
        "Ex-Senior Resident Pediatrician, AIIMS",
        "Over 12,000+ Child Immunizations & Newborn Health Assessments",
        "Dedicated Child-Friendly Clinic with Play Area & Painless Vaccination",
      ],
      hobbies: ["Children's Story Writing", "Gardening", "Swimming"],
      likes: "Child development psychology, infant nutrition, family wellness",
      newAccountState: false,
    },
    clinic: {
      name: "Bloom Child Care & Pediatric Center",
      address: "DSS 45, Main Market, Sector 20",
      contactNumber: "+91 172 258 4433",
      lat: 30.6725,
      long: 76.8584,
      city: "Panchkula",
      state: "Haryana",
      country: "India",
      fullAddress: {
        building: "DSS 45",
        floor: "Ground Floor",
        market: "Main Commercial Market",
        sector: "Sector 20",
        city: "Panchkula",
        state: "Haryana",
        pincode: "134116",
      },
      day: standardWeekSchedule,
      clinicPhotos: [
        "/images/clinics/exterior.jpg",
        "/images/clinics/reception.jpg",
        "/images/clinics/exam_room.jpg",
      ],
      workPhotos: [
        "/images/clinics/procedure_room.jpg",
        "/images/clinics/exam_room.jpg",
      ],
    },
    services: [
      {
        treatmentName: "Pediatric Growth & Milestone Checkup",
        description: "Comprehensive physical checkup, milestone tracking, neurological reflexes, cognitive and nutritional health evaluation for infants and kids.",
        fees: 950,
        duration: 30,
        limit: 20,
        specialty: "Pediatrics",
      },
      {
        treatmentName: "Painless Child Immunization & Vaccination",
        description: "Government and WHO recommended painless vaccine administration with digital vaccine certificate tracking.",
        fees: 1300,
        duration: 30,
        limit: 25,
        specialty: "Pediatrics",
      },
      {
        treatmentName: "Childhood Allergy & Asthma Nebulization",
        description: "Specialized pediatric pulmonary and allergy evaluation with customized nebulization and inhaler training.",
        fees: 1400,
        duration: 40,
        limit: 12,
        specialty: "Pediatrics",
      },
    ],
    reviews: [
      {
        rating: 5,
        comment: "Dr. Priya is amazing with toddlers! My 3-year old daughter didn't cry at all during her vaccination visit in Sector 20 Panchkula. Truly wonderful doctor.",
        date: "16th Aug, 2026",
      },
      {
        rating: 4.9,
        comment: "Very detailed growth counseling and sound advice on child nutrition. Highly recommended for all parents in Panchkula!",
        date: "08th Aug, 2026",
      },
    ],
  },
  {
    doctor: {
      name: "Vikramaditya Verma",
      email: "dr.vikram.verma@cliniccare.com",
      mobile: "9814123453",
      password: "DoctorPassword@123",
      degree: "MBBS, MS (Orthopedics, PGIMER), MCh (Joint Replacement)",
      licenseNumber: "PMC-CHD-553198",
      gender: "male",
      applicationStatus: "completed",
      adminMessage: "Approved and verified orthopedic surgeon.",
      dob: new Date("1983-02-14"),
      specialization: "Orthopedic Surgeon & Sports Injury Specialist",
      status: true,
      isVerified: true,
      profileUrl: "/images/doctors/dr_vikram_rao.jpg",
      signatureUrl: "/images/documents/signature_sample.jpg",
      licenseUrl: "/images/documents/license_sample.jpg",
      degreeUrl: "/images/documents/degree_sample.jpg",
      experience: 16,
      highlights: [
        "Fellowship in Arthroscopy & Robotic Joint Replacement (Germany)",
        "Over 4,200+ successful knee & hip joint replacements",
        "Sports Medicine Consultant for North Zone Athletes",
        "Pioneer in non-surgical minimally invasive spine & disc treatments",
      ],
      hobbies: ["Lawn Tennis", "Trekking in Himachal Hills", "Fitness Training"],
      likes: "Biomechanics, robotic surgery advancements, athletic recovery",
      newAccountState: false,
    },
    clinic: {
      name: "Apex Ortho & Joint Replacement Clinic",
      address: "SCO 210-211, Sector 22-B",
      contactNumber: "+91 172 271 6789",
      lat: 30.7351,
      long: 76.7725,
      city: "Chandigarh",
      state: "Chandigarh",
      country: "India",
      fullAddress: {
        building: "SCO 210-211",
        floor: "1st & 2nd Floor",
        sector: "Sector 22-B",
        city: "Chandigarh",
        state: "Chandigarh",
        pincode: "160022",
      },
      day: standardWeekSchedule,
      clinicPhotos: [
        "/images/clinics/exterior.jpg",
        "/images/clinics/reception.jpg",
        "/images/clinics/exam_room.jpg",
      ],
      workPhotos: [
        "/images/clinics/procedure_room.jpg",
        "/images/clinics/exam_room.jpg",
      ],
    },
    services: [
      {
        treatmentName: "Joint Pain, Osteoarthritis & PRP Consultation",
        description: "Comprehensive mobility evaluation, digital X-ray correlation, joint lubrication therapies, and personalized rehabilitation programs.",
        fees: 1600,
        duration: 35,
        limit: 15,
        specialty: "Orthopedics",
      },
      {
        treatmentName: "Sports Injury & Ligament Rehabilitation",
        description: "Advanced clinical diagnosis for ACL, meniscus, and rotator cuff injuries with sport-specific return-to-play protocols.",
        fees: 2200,
        duration: 45,
        limit: 10,
        specialty: "Orthopedics",
      },
      {
        treatmentName: "Spine, Disc & Sciatica Non-Surgical Care",
        description: "Non-surgical decompression consultation, postural alignment assessment, and targeted therapeutic exercise prescription.",
        fees: 1800,
        duration: 40,
        limit: 12,
        specialty: "Orthopedics",
      },
    ],
    reviews: [
      {
        rating: 5,
        comment: "Dr. Vikramaditya resolved my chronic knee pain without needing invasive surgery. The best orthopedic clinic in Chandigarh Sector 22!",
        date: "11th Aug, 2026",
      },
      {
        rating: 4.8,
        comment: "Top tier orthopedic specialist. The rehabilitation plan helped me get back to playing badminton in just 4 weeks.",
        date: "03rd Aug, 2026",
      },
    ],
  },
  {
    doctor: {
      name: "Ananya Mukherjee",
      email: "dr.ananya.mukherjee@cliniccare.com",
      mobile: "9814123454",
      password: "DoctorPassword@123",
      degree: "MBBS, MD (Medicine, PGIMER), DM (Neurology)",
      licenseNumber: "HMC-PKL-901423",
      gender: "female",
      applicationStatus: "completed",
      adminMessage: "Approved and verified neurologist.",
      dob: new Date("1985-07-03"),
      specialization: "Neurologist & Cognitive Specialist",
      status: true,
      isVerified: true,
      profileUrl: "/images/doctors/dr_ananya_mukherjee.jpg",
      signatureUrl: "/images/documents/signature_sample.jpg",
      licenseUrl: "/images/documents/license_sample.jpg",
      degreeUrl: "/images/documents/degree_sample.jpg",
      experience: 15,
      highlights: [
        "Consultant Neurologist, Ex-Faculty PGIMER Chandigarh",
        "Author of 28+ Peer-Reviewed International Neurology Papers",
        "Specialist in Chronic Migraine Botox Therapy & Epilepsy Management",
        "Leading Comprehensive Memory & Cognitive Health Clinic in Tricity",
      ],
      hobbies: ["Chess", "Reading Historical Non-fiction", "Indian Classical Sitar"],
      likes: "Neuroplasticity research, cognitive wellness, meditation",
      newAccountState: false,
    },
    clinic: {
      name: "NeuroCare Brain & Spine Center",
      address: "Plot No. 12, Swastik Vihar, Sector 5, MDC",
      contactNumber: "+91 172 255 9090",
      lat: 30.7028,
      long: 76.8485,
      city: "Panchkula",
      state: "Haryana",
      country: "India",
      fullAddress: {
        plot: "Plot No. 12",
        building: "Swastik Vihar Complex",
        sector: "Sector 5, MDC",
        city: "Panchkula",
        state: "Haryana",
        pincode: "134109",
      },
      day: standardWeekSchedule,
      clinicPhotos: [
        "/images/clinics/exterior.jpg",
        "/images/clinics/reception.jpg",
        "/images/clinics/exam_room.jpg",
      ],
      workPhotos: [
        "/images/clinics/procedure_room.jpg",
        "/images/clinics/exam_room.jpg",
      ],
    },
    services: [
      {
        treatmentName: "Chronic Migraine & Cluster Headache Care",
        description: "Specialized clinical diagnosis for tension, cluster, and chronic migraines with modern preventive medications and lifestyle mapping.",
        fees: 1800,
        duration: 40,
        limit: 14,
        specialty: "Neurology",
      },
      {
        treatmentName: "Memory Loss & Cognitive Health Exam",
        description: "Standardized neuro-psychological assessments, early dementia screening, and personalized brain health preservation therapy.",
        fees: 2500,
        duration: 60,
        limit: 8,
        specialty: "Neurology",
      },
      {
        treatmentName: "Peripheral Neuropathy & Nerve Assessment",
        description: "Diagnostic nerve assessment for tingling, numbness, diabetic neuropathy, and muscle weakness syndromes.",
        fees: 2100,
        duration: 45,
        limit: 10,
        specialty: "Neurology",
      },
    ],
    reviews: [
      {
        rating: 5,
        comment: "Dr. Ananya Mukherjee is one of the finest neurologists in the region. Her migraine treatment has completely transformed my daily life.",
        date: "15th Aug, 2026",
      },
      {
        rating: 4.9,
        comment: "Very compassionate and deeply knowledgeable doctor. Her clinic staff in MDC Sector 5 Panchkula is also extremely polite and prompt.",
        date: "09th Aug, 2026",
      },
    ],
  },
];

async function seedDatabase() {
  try {
    console.log(`Connecting to MongoDB (${MONGODB_URI})...`);
    await mongoose.connect(MONGODB_URI);
    console.log(`Connected successfully to MongoDB database: "${mongoose.connection.name}"!`);

    // Clear existing data cleanly
    console.log("Clearing existing Doctors, Clinics, Services, Ratings...");
    await Doctor.deleteMany({});
    await Clinic.deleteMany({});
    await Service.deleteMany({});
    await Rating.deleteMany({});
    console.log("Collections cleared.");

    // Seed Sample Patients/Users
    console.log("Seeding patient users...");
    const createdUsers = [];
    for (const userData of sampleUsers) {
      let existingUser = await User.findOne({
        $or: [{ email: userData.email }, { mobile: userData.mobile }],
      });
      if (!existingUser) {
        const user = new User(userData);
        await user.save();
        createdUsers.push(user);
      } else {
        // Update user to verified status
        existingUser.name = userData.name;
        existingUser.isVerified = true;
        existingUser.status = true;
        existingUser.city = userData.city;
        existingUser.state = userData.state;
        existingUser.country = userData.country;
        existingUser.pincode = userData.pincode;
        await existingUser.save();
        createdUsers.push(existingUser);
      }
    }
    console.log(`Created/Verified ${createdUsers.length} patient users.`);

    // Seed Doctors, Clinics, Services, Ratings
    for (let i = 0; i < doctorsData.length; i++) {
      const data = doctorsData[i];
      console.log(`Seeding Doctor: Dr. ${data.doctor.name}...`);

      // 1. Create Doctor
      const doctor = new Doctor(data.doctor);
      await doctor.save();

      // 2. Create Clinic
      const clinicData = {
        ...data.clinic,
        doctorId: doctor._id,
      };
      const clinic = new Clinic(clinicData);
      await clinic.save();

      // 3. Create Services
      for (const serviceData of data.services) {
        const service = new Service({
          ...serviceData,
          doctorId: doctor._id,
          clinicId: clinic._id,
        });
        await service.save();
      }

      // 4. Create Ratings/Reviews
      for (let r = 0; r < data.reviews.length; r++) {
        const reviewData = data.reviews[r];
        const assignedUser = createdUsers[r % createdUsers.length];
        const rating = new Rating({
          rating: reviewData.rating,
          comment: reviewData.comment,
          date: reviewData.date,
          userId: assignedUser._id,
          doctorId: doctor._id,
        });
        await rating.save();
      }
    }

    console.log("--- SEEDING COMPLETED SUCCESSFULLY ---");
    console.log("Summary:");
    console.log(`Doctors: ${await Doctor.countDocuments()}`);
    console.log(`Clinics: ${await Clinic.countDocuments()}`);
    console.log(`Services: ${await Service.countDocuments()}`);
    console.log(`Ratings: ${await Rating.countDocuments()}`);
    console.log(`Users: ${await User.countDocuments()}`);

    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
