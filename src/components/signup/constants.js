export const SUPPORT_EMAIL = "nstephub@gmail.com";
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const GENDER_OPTIONS = ["Male", "Female", "Prefer not to say"];

export const RELATIONSHIP_OPTIONS = [
  "Single",
  "Married",
  "Dating (In a relationship)",
  "Divorced",
  "Separated",
  "Widowed",
  "Prefer not to say",
];

export const RELIGION_OPTIONS = [
  "Christian",
  "Islam",
  "Hinduism",
  "Other",
  "Prefer not to say",
];

export const ROLE_ICON = {
  Client: "school-outline",
  Counselor: "people-outline",
  Admin: "shield-checkmark-outline",
};

export const COUNSELOR_SPECIALIZATIONS = [
  "Career Guidance",
  "Family",
  "Financial",
  "Academic / School",
  "Drug & Substance",
  "Relationships",
  "Mental Health",
  "Trauma",
  "Campus Transition",
  "Grief & Loss",
  "After Campus Transition",
  "Couples & Premarital",
  "Adolescent & Teen Support",
  "Addiction & Behavioral Recovery",
  "Spirituality & Faith-Based",
  "Parenting & Family Dynamics",
  "Life Coaching & Personal Growth",
  "Workplace Stress & Burnout",
];

export const digitsOnly = (v) => v.replace(/[^0-9]/g, "");
export const phoneChars = (v) => v.replace(/[^0-9+\s\-()]/g, "");

export const validateKenyanPhone = (phone) => {
  if (!phone) return { isValid: false, message: "Enter your phone number." };
  const clean = phone.replace(/[\s\-()]/g, "");
  if (!/^(?:(?:\+?254)|0)?([71]\d{8})$/.test(clean)) {
    return {
      isValid: false,
      message: "Use a Kenyan number starting with 07, 01 or +254.",
    };
  }
  return { isValid: true };
};

export const initialForm = {
  email: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  middleName: "",
  surname: "",
  phoneNo: "",
  altPhoneNo: "",
  gender: "",
  age: "",
  county: "",
  relationshipStatus: "",
  religion: "",
  otherReligion: "",
  about: "",
  yearsOfExperience: "",
  specializations: [],
  customSpecializations: [{ id: 1, text: "" }],
  emergencyPhone: "",
  emergencyRelationship: "",
};

export function buildProfilePayload(
  role,
  formData,
  userId,
  cleanEmail,
  fullName,
) {
  const isClient = role === "Client";
  const isCounselor = role === "Counselor";
  const isAdmin = role === "Admin";

  const religion =
    formData.religion === "Other"
      ? formData.otherReligion.trim()
      : formData.religion;

  const payload = {
    id: userId,
    email: cleanEmail,
    first_name: formData.firstName.trim(),
    middle_name: formData.middleName.trim() || null,
    surname: formData.surname.trim(),
    full_name: fullName,
    role,
    phone_no: formData.phoneNo.trim(),
    alt_phone_no: formData.altPhoneNo.trim() || null,
    relationship_status: formData.relationshipStatus,
    religion,
    approved: isClient,
    suspended: false,
  };

  if (isClient) {
    payload.gender = formData.gender;
    payload.age = formData.age ? parseInt(formData.age, 10) : null;
    payload.county = formData.county.trim();
    payload.emergency_phone = formData.emergencyPhone.trim();
    payload.emergency_relationship = formData.emergencyRelationship.trim();
  }

  if (isCounselor) {
    payload.age = formData.age ? parseInt(formData.age, 10) : null;
    payload.gender = formData.gender;
    payload.years_of_experience = formData.yearsOfExperience
      ? parseInt(formData.yearsOfExperience, 10)
      : null;
    const customSpecs = formData.customSpecializations
      .map((s) => s.text.trim())
      .filter(Boolean);
    payload.specializations = [
      ...new Set([...formData.specializations, ...customSpecs]),
    ];
    payload.about = formData.about.trim();
  }

  if (isAdmin) {
    payload.age = formData.age ? parseInt(formData.age, 10) : null;
    payload.about = formData.about.trim();
  }

  return payload;
}
