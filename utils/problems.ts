import { trim } from 'lodash';

export const getECMPDCodes = (testComment: string): string[] => {
  if (!testComment || !testComment.length) {
    return [];
  }

  return testComment.replace('eCube:', '').split(',');
};

export const getMCCMissingCodes = (testComment: string): string[] => {
  if (!testComment || !testComment.length) {
    return [];
  }

  return trim(testComment.replace('MCC Missing codes are ', ''), ', ').split(',');
};
