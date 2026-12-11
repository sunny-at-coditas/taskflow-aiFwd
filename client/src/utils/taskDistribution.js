export function getTaskDistribution(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];

  const definitions = [
    { status: "To Do", color: "var(--sunset-status-info)" },
    { status: "In Progress", color: "var(--sunset-status-warning)" },
    { status: "Done", color: "var(--sunset-status-success)" },
  ];

  const counts = new Map(definitions.map(({ status }) => [status, 0]));
  let total = 0;

  for (const task of list) {
    const status = task?.status;
    if (counts.has(status)) {
      counts.set(status, counts.get(status) + 1);
      total += 1;
    }
  }

  const segments = definitions.map(({ status, color }) => {
    const count = counts.get(status);
    return {
      status,
      count,
      percentage: total === 0 ? 0 : Math.round((count / total) * 100),
      color,
    };
  });

  return { total, segments };
}
