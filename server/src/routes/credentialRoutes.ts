import { Router } from 'express';
import * as ctrl from '../controllers/credentialController.js';
import { authenticate } from '../middleware/auth.js';
import { resolveWorkspace, requireWorkspace } from '../middleware/workspace.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import {
  createCredentialSchema,
  updateCredentialSchema,
  listCredentialQuerySchema,
} from '../validators/credentialValidators.js';

const router = Router();
router.use(authenticate, resolveWorkspace, requireWorkspace);

// Telecallers see, reveal and update only the logins they manage (enforced in the controller).
router.get('/', validate(listCredentialQuerySchema, 'query'), ctrl.listCredentials);
router.post('/', requireRole('superadmin'), validate(createCredentialSchema), ctrl.createCredential);
router.get('/:id/password', ctrl.revealPassword);
router.put('/:id', validate(updateCredentialSchema), ctrl.updateCredential);
router.delete('/:id', requireRole('superadmin'), ctrl.deleteCredential);

export default router;
