export function createTaskController(taskService) {
  return {
    create(request, response) {
      const task = taskService.create(request.body);
      response.status(201).location(`/api/tasks/${task.id}`).json({ task });
    },

    findById(request, response) {
      response.json({ task: taskService.findById(request.params.id) });
    },

    list(_request, response) {
      response.json({ tasks: taskService.list() });
    },

    update(request, response) {
      response.json({
        task: taskService.update(request.params.id, request.body),
      });
    },

    delete(request, response) {
      taskService.delete(request.params.id);
      response.status(204).end();
    },
  };
}
