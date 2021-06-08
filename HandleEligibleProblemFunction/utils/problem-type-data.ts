import { uniq, trim } from 'lodash';
import { Context } from '@azure/functions';
import { ECMPDProblemData, IProblemHubDataDTO, MCCProblemData, MPDProblemData } from '../../types';
import { processNewItemsFromRepository } from '../../services/api-ords';

export const getProblemTypeData = (problem: IProblemHubDataDTO, context: Context): Promise<string | null> => {
  if (problem.problemTypeCode === 'ECMPD') {
    return getDataForECMPD(problem, context);
  }
  if (problem.problemTypeCode === 'MPD') {
    return getDataForMPD(problem, context);
  }
  if (problem.problemTypeCode === 'MCC') {
    return getDataForMCC(problem, context);
  }

  return null;
};

const getDataForECMPD = async (problem: IProblemHubDataDTO, context: Context): Promise<string> => {
  const codes: string[] = getECMPDCodes(problem.testComment);
  const problemCodeItems: ECMPDProblemData[] = await processNewItemsFromRepository<ECMPDProblemData>({
    subRoute: process.env.ORDS_PROBLEM_LOG_ECMPD_CODES_ENDPOINT,
    context,
  });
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

const getDataForMPD = async (problem: IProblemHubDataDTO, context: Context): Promise<string> => {
  const mdpDataItems: MPDProblemData[] = await processNewItemsFromRepository<MPDProblemData>({
    subRoute: process.env.ORDS_PROBLEM_LOG_MPD_DATA_ENDPOINT,
    context,
  });
  const filteredItems =
    mdpDataItems && mdpDataItems.length
      ? mdpDataItems.filter((item) => item.problemLogDataFk === problem.problemLogDataPk)
      : [];

  return JSON.stringify({
    aoeResultTestCode: uniq(filteredItems.map((item) => item.aoeResultTestCode)),
    aoeResultTestName: uniq(filteredItems.map((item) => item.aoeResultTestName)),
  });
};

const getDataForMCC = async (problem: IProblemHubDataDTO, context: Context): Promise<string> => {
  const mccDataItems: MCCProblemData[] = await processNewItemsFromRepository<MCCProblemData>({
    subRoute: process.env.ORDS_PROBLEM_LOG_MCC_CODES_ENDPOINT,
    context,
  });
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
