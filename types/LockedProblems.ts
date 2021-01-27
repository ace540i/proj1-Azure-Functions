export interface ILockedProblemsDTO {
  id: number;
  problemId: number;
  userId: string | null;
  checkedOutBy: string | null;
  lastActiveDateTime: string;
  checkedOutDateTime: string;
}
