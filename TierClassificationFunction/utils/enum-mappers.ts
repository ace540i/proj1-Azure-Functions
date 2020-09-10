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
    AL: 2,
    ES: 3,
    EM: 4,
    EN: 5,
    CO: 6,
    CK: 7,
    SF: 8,
    NE: 9,
    ST: 10,
    PO: 11,
  };

  if (map[patientType] === undefined) {
    throw new Error(`Invalid patient type: ${patientType}`);
  }

  return map[patientType];
};
