export const getFacilityTypeValue = (intExtStudy: string): number => {
  const map = {
    I: 0,
    E: 1,
    S: 2,
  };

  if (map[intExtStudy] === undefined) {
    throw new Error(`Invalid facility type: ${intExtStudy}`);
  }

  return map[intExtStudy];
};

export const getPatientTypeValue = (patientType: string | null | undefined): number => {
  if (!patientType) {
    return 0;
  }

  const map = {
    AC: 1,
    ES: 2,
    EN: 3,
    NE: 4,
    PO: 5,
    CK: 6,
    CO: 7,
    EM: 8,
    SF: 9,
    ST: 10,
  };

  if (map[patientType] === undefined) {
    throw new Error(`Invalid patient type: ${patientType}`);
  }

  return map[patientType];
};
