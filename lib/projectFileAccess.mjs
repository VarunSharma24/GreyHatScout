export function ownedProjectWhere(userId, projectId) {
  return {
    id: projectId,
    ownerId: userId,
  };
}

export function ownedProjectFileWhere(userId, projectId, fileId) {
  return {
    id: fileId,
    projectId,
    project: {
      is: {
        ownerId: userId,
      },
    },
  };
}
