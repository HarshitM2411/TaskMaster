import { IUser } from '../models/user.model';
import { ITeam } from '../models/team.model';
import { ITask } from '../models/task.model';
import { IAttachment } from '../models/attachment.model';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      team?: ITeam;
      task?: ITask;
      attachment?: IAttachment;
    }
  }
}
