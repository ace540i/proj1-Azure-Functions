export interface ILockedProblemsDTO {
  id: number;
  problemId: number;
  checkedOutBy: string | null;
  checkedOutDateTime: string;
  userId: string | null;
  lastActiveDateTime: string;
}
