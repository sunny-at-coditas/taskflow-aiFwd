const SEGMENT_DEFINITIONS = [
  { key: "todo", label: "To Do", color: "#3b82f6" },
  { key: "in-progress", label: "In Progress", color: "#f59e0b" },
  { key: "done", label: "Done", color: "#22c55e" },
];

const STATUS_TO_KEY = {
  todo: "todo",
  "to-do": "todo",
  "in-progress": "in-progress",
  inprogress: "in-progress",
  done: "done",
};

export function getTaskStatusDistribution(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  const counts = {
    todo: 0,
    "in-progress": 0,
    done: 0,
  };

  for (const task of list) {
    if (!task || typeof task.status !== "string") {
      continue;
    }
    const normalized = task.status.trim().toLowerCase().replace(/[\s_]+/g, "-");
    const key = Object.hasOwn(STATUS_TO_KEY, normalized) ? STATUS_TO_KEY[normalized] : undefined;
    if (key) {
      counts[key] += 1;
    }
  }

  const total = SEGMENT_DEFINITIONS.reduce((sum, segment) => sum + counts[segment.key], 0);
  let startAngle = -90;

  return SEGMENT_DEFINITIONS.map((segment) => {
    const count = counts[segment.key];
    const percentage = total === 0 ? 0 : Math.round((count / total * 100) * 10) / 10;
    const sweep = total === 0 ? 0 : (count / total) * 360;
    const endAngle = startAngle + sweep;
    const result = {
      key: segment.key,
      label: segment.label,
      count,
      percentage,
      color: segment.color,
      startAngle,
      endAngle,
    };
    startAngle = endAngle;
    return result;
  });
}

export default getTaskStatusDistribution;
