export function getDashboardGreeting(date) {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    return "Early grind";
  }

  if (hour >= 12 && hour < 17) {
    return "Stack's hot";
  }

  if (hour >= 17 && hour < 22) {
    return "Ops after dark";
  }

  if (hour >= 2 && hour < 5) {
    return "Insomnia-powered development";
  }

  return "No sleep, just builds";
}

export function getNextDashboardGreetingChange(date) {
  const boundaries = [2, 5, 12, 17, 22];

  for (const hour of boundaries) {
    const nextChange = new Date(date);
    nextChange.setHours(hour, 0, 0, 0);

    if (nextChange > date) {
      return nextChange;
    }
  }

  const nextDayChange = new Date(date);
  nextDayChange.setDate(nextDayChange.getDate() + 1);
  nextDayChange.setHours(boundaries[0], 0, 0, 0);

  return nextDayChange;
}
