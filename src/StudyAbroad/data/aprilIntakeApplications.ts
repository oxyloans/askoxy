// Intake applications (study-abroad leads) submitted from the April intake section.
// The leads API has no "list my leads" endpoint yet, so submitted applications are
// kept per user in localStorage and shown in Dashboard → My Applications.
// Replace getIntakeApplications with an API call once the backend offers one.

export interface IntakeApplicationUniversity {
  id: string;
  name: string;
  logo: string | null;
  campusCity: string | null;
}

export interface IntakeApplication {
  leadId: string;
  submittedAt: string; // ISO date
  intakeLabel: string; // e.g. "April 2027 Intake"
  studyLevel: string;
  country: string;
  universities: IntakeApplicationUniversity[];
}

const keyFor = (userId: string) => `studyAbroadIntakeApplications:${userId}`;

export const getIntakeApplications = (
  userId: string | null | undefined,
): IntakeApplication[] => {
  if (!userId) return [];
  try {
    const list = JSON.parse(localStorage.getItem(keyFor(userId)) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const saveIntakeApplication = (
  userId: string | null | undefined,
  app: IntakeApplication,
) => {
  if (!userId) return;
  const list = getIntakeApplications(userId).filter(
    (a) => a.leadId !== app.leadId,
  );
  localStorage.setItem(keyFor(userId), JSON.stringify([app, ...list]));
};
