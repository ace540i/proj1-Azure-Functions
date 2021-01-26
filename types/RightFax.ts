export interface RightFax {
  jobType: 'fax' | 'print';
  destination: string;
  reportFileName: string;
  reportGuid: string;
  triggeredBy: string;
}
