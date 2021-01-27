export interface RightFax {
  jobType: 'fax' | 'print';
  destination: string;
  reportFileName: string;
  container: 'immediate' | 'summary';
  reportGuid: string;
  triggeredBy: string;
}
