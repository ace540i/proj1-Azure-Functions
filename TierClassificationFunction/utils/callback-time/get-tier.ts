export const getTier = (tier: number, patientType: number): string => {
  if (tier === 2 && patientType === 1) {
    return 'aki';
  }

  return tier.toString();
};
