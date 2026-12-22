export function createUniversityController(service) {
  const handle = (action, status = 200) => async (req, res, next) => {
    try {
      res.status(status).json(await action(req));
    }
    catch (error) {
      next(error);
    }
  };
  return {
    update: handle(req => service.update(req.params.id, req.body)),
    create: handle(req => service.create(req.body), 201),
    remove: handle(req => service.remove(req.params.id)),
    deleteCapability: handle(() => service.deleteCapability()),
    list: handle(req => service.list(req.query)),
    detail: handle(req => service.detail(req.params.id)),
    filters: handle(() => service.filters()),
    homepage: handle(req => service.homepage(req.query)),
  };
}
