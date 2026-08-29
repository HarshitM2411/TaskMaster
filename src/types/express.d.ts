import { IUser } from '../models/user.model';
import { ITeam } from '../models/team.model';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      team?: ITeam;
    }
  }
}
