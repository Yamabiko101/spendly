import * as authService from '../services/authService.js';

// Controllers are thin: read the request, call a service, send the response.
// The rules ("is the password right?") live in the services.

export async function register(req, res) {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({ user, token });
}

export async function login(req, res) {
  const { user, token } = await authService.login(req.body);
  res.status(200).json({ user, token });
}

export async function me(req, res) {
  res.status(200).json({ user: req.user });
}

export async function updateMe(req, res) {
  const user = await authService.updateProfile(req.user, req.body);
  res.status(200).json({ user });
}

export async function changePassword(req, res) {
  const { user, token } = await authService.changePassword(req.user, req.body);
  res.status(200).json({ user, token });
}
