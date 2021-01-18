import { LabLocationEnum } from './LabLocationEnum';

export interface ILockedFacilityDTO {
  id: number;
  hlabFacilityNumber: string | null;
  labLocation: LabLocationEnum;
  checkedOutBy: string | null;
  checkedOutDateTime: string;
  userId: string | null;
  lastActiveDateTime: string;
}
