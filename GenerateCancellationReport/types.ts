export interface PdfCancellationReportData {
  hlabNumber: string;
  facilityNumber: string;
  facilityName: string;
  medicalDirector: string;
  facilityAddress: string;
  facilityPhoneNumber: string;
  items: CancellationReportGroup[];
  printTime: string;
}

export interface CancellationReportGroup {
  requisitionId: string;
  doctor: string;
  patientName: string;
  testResults: CancellationReportGroupItem[];
}

export interface CancellationReportGroupItem {
  orderTestName: string;
  collectionDate: string;
  receivedDate: string;
  cancellationReason: string;
}
