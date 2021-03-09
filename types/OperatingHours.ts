import { DayTypeEnum } from './DayTypeEnum';

export interface IOperatingHoursDTO {
  id: number;
  dayType: DayTypeEnum;
  openTime: string;
  closeTime: string;
}
