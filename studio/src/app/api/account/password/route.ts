/** POST /api/account/password: the signed-in owner. Changes the password and ends every other session. */
import {withRoute} from '@/lib/route';
import {changePassword} from '@/services/auth.service';

export const POST = withRoute({access: 'user', json: true}, ({session, body}) =>
  changePassword(session, {
    currentPassword: body.currentPassword,
    newPassword: body.newPassword,
  }),
);
