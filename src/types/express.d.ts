import { IUser } from '../models/user.model';
import { ITeam } from '../models/team.model';
import { ITask } from '../models/task.model';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      team?: ITeam;
      task?: ITask;
    }
  }
}
