// Loaded before every test file (see "test" in package.json).
// Setting NODE_ENV here instead of in the npm script works on Windows, macOS and Linux.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test-secret';
