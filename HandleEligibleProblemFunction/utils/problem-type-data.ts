import { uniq, trim } from 'lodash';
import { ECMPDProblemData, IProblemHubDataDTO, MCCProblemData, MPDProblemData } from '../../types';
import { fetchNewItemsFromRepository } from '../../services/api-ords';

export const getProblemTypeData = (problem: IProblemHubDataDTO): Promise<string | null> => {
  if (problem.problemTypeCode === 'ECMPD') {
    return getDataForECMPD(problem);
  }
  if (problem.problemTypeCode === 'MPD') {
    return getDataForMPD(problem);
  }
  if (problem.problemTypeCode === 'MCC') {
    return getDataForMCC(problem);
  }

  return null;
};

export const getDataForECMPD = async (problem: IProblemHubDataDTO): Promise<string> => {
  const codes: string[] = getECMPDCodes(problem.testComment);
  const problemCodeItems: ECMPDProblemData[] = await fetchNewItemsFromRepository<ECMPDProblemData>(
    'problem_log_ecmpd_codes',
  );
  const filteredItems =
    problemCodeItems && problemCodeItems.length
      ? problemCodeItems.filter((item) => codes.includes(item.paneltestcd))
      : [];

  return JSON.stringify({
    paneltestcd: uniq(filteredItems.map((item) => item.paneltestcd)),
    analytecd: uniq(filteredItems.map((item) => item.analytecd)),
    prompt: uniq(filteredItems.map((item) => trim(item.prompt))),
  });
};

export const getDataForMPD = async (problem: IProblemHubDataDTO): Promise<string> => {
  const mdpDataItems: MPDProblemData[] = await fetchNewItemsFromRepository<MPDProblemData>('problem_log_mpd_data');
  const filteredItems =
    mdpDataItems && mdpDataItems.length
      ? mdpDataItems.filter((item) => item.problemLogDataFk === problem.problemLogDataPk)
      : [];

  return JSON.stringify({
    aoeResultTestCode: uniq(filteredItems.map((item) => item.aoeResultTestCode)),
    aoeResultTestName: uniq(filteredItems.map((item) => item.aoeResultTestName)),
  });
};

export const getDataForMCC = async (problem: IProblemHubDataDTO): Promise<string> => {
  const mccDataItems: MCCProblemData[] = await fetchNewItemsFromRepository<MCCProblemData>('problem_log_mcc_codes');
  const preFilteredItems =
    mccDataItems && mccDataItems.length ? mccDataItems.filter((item) => item.testcd === problem.orderTestCode) : [];
  const missingCodes = getMCCMissingCodes(problem.problemTypeComment);
  const filteredItems = preFilteredItems.filter((item) => missingCodes.includes(item.parenttestcd));
  const resultNames = uniq(filteredItems.map((item) => item.resultname));

  return JSON.stringify({
    resultname: resultNames,
  });
};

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
