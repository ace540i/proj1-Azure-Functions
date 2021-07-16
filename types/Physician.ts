export interface IPhysicianDTO {
  id: number;
  npi: string;
  staffType: number | null;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  fullName: string | null;
  title: string | null;
  phone: string | null;
  fax: string | null;
  pgName: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  COB: string | null;
  inFacFlg: number | null;
  dateSyncedWithCorp: string;
}

export interface ICorpPhysicianDTO {
  address: string[];
  emails: string[];
  firstName: string;
  middleName: string;
  lastName: string;
  npi: string;
  phoneWork: string;
  phoneFax: string;
  practiceGrpName: string;
  providerId: string;
  providerSid: string;
  providerType: string;
  sex: string;
  city: string;
  state: string;
  status: string;
  upin: string;
  salutation: string;
  zip: string;
}
