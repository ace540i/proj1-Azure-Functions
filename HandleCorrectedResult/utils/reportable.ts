import { ResultDataDTO } from '../../types';

interface ReportableCorrectionParsingResult {
  reportableCorrections: ResultDataDTO[];
  otherCorrections: ResultDataDTO[];
}

export const parseReportableCorrections = (groupedResults: ResultDataDTO[]): ReportableCorrectionParsingResult => {
  const reportableCorrections = [];
  const otherCorrections = [];

  const searchText = 'Previously reported result of'.toLowerCase();

  for (const result of groupedResults) {
    if (result.resultComments && result.resultComments.toLowerCase().includes(searchText)) {
      reportableCorrections.push(result);
    } else {
      otherCorrections.push(result);
    }
  }

  return { reportableCorrections, otherCorrections };
};
