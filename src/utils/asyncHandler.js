/**
 * Wraps an async Express route handler and forwards thrown errors to next(error).
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
