import AdminStep2 from "./steps/admin/AdminStep2";
import ClientStep2 from "./steps/client/ClientStep2";
import ClientStep3 from "./steps/client/ClientStep3";
import CounselorStep2 from "./steps/counselor/CounselorStep2";
import StaffStep3 from "./steps/counselor/CounselorStep3";
import Step1Account from "./steps/Step1Account";

export default function RoleStepRenderer({
  step,
  role,
  formData,
  errors,
  loading,
  showPassword,
  showConfirm,
  setShowPassword,
  setShowConfirm,
  updateField,
  setErrors,
  onGoToLogin,
}) {
  if (step === 1) {
    return (
      <Step1Account
        formData={formData}
        errors={errors}
        loading={loading}
        showPassword={showPassword}
        showConfirm={showConfirm}
        setShowPassword={setShowPassword}
        setShowConfirm={setShowConfirm}
        updateField={updateField}
        onGoToLogin={onGoToLogin}
      />
    );
  }

  if (step === 2) {
    if (role === "Counselor") {
      return (
        <CounselorStep2
          formData={formData}
          errors={errors}
          loading={loading}
          updateField={updateField}
          setErrors={setErrors}
        />
      );
    }
    if (role === "Admin") {
      return (
        <AdminStep2
          formData={formData}
          errors={errors}
          loading={loading}
          updateField={updateField}
        />
      );
    }
    return (
      <ClientStep2
        formData={formData}
        errors={errors}
        loading={loading}
        updateField={updateField}
      />
    );
  }

  if (role === "Client") {
    return (
      <ClientStep3
        formData={formData}
        errors={errors}
        loading={loading}
        updateField={updateField}
      />
    );
  }

  return (
    <StaffStep3
      formData={formData}
      errors={errors}
      loading={loading}
      updateField={updateField}
    />
  );
}
