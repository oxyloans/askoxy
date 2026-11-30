import { useState, useEffect } from "react";

export interface TaskGreeting {
  src: string;
  alt: string;
  gender: "girl" | "men";
  timeOfDay: "morning" | "afternoon" | "evening";
  greeting: string;
}

export const GREETING_IMAGES = {
  girl: {
    morning: "https://i.ibb.co/pBMh2vhf/girl-good-morning.png",
    afternoon: "https://i.ibb.co/JW4hkNQs/girl-good-after-noon.png",
    evening: "https://i.ibb.co/KczdhW4q/girl-godd-evening.png",
  },
  men: {
    morning: "https://i.ibb.co/pjHdxRZH/men-good-morning.png",
    afternoon: "https://i.ibb.co/TMKWXnmF/men-afternoon.png",
    evening: "https://i.ibb.co/7dxHBWjT/men-good-evening.png",
  },
} as const;

export const getTaskGreetingImage = (): TaskGreeting => {
  const now = new Date();
  const currentDayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  // Anchor date: Nov 30, 2026 (Month is 0-indexed: 10 = November)
  const anchorDayStart = new Date(2026, 10, 30).getTime();
  const diffDays = Math.floor(
    (currentDayStart - anchorDayStart) / (1000 * 60 * 60 * 24)
  );

  // Alternates day-by-day: Day 1 (diff 0) is girl, Day 2 (diff 1) is men, etc.
  const isGirlDay = Math.abs(diffDays) % 2 === 0;
  const gender: "girl" | "men" = isGirlDay ? "girl" : "men";

  const hour = now.getHours();
  let timeOfDay: "morning" | "afternoon" | "evening" = "morning";
  let greeting = "Good Morning";

  if (hour < 12) {
    timeOfDay = "morning";
    greeting = "Good Morning";
  } else if (hour < 17) {
    timeOfDay = "afternoon";
    greeting = "Good Afternoon";
  } else {
    timeOfDay = "evening";
    greeting = "Good Evening";
  }

  const src = GREETING_IMAGES[gender][timeOfDay];
  const alt = `Oxy Employee - ${isGirlDay ? "Girl" : "Men"} ${greeting}`;

  return { src, alt, gender, timeOfDay, greeting };
};

export const useTaskGreetingImage = (): TaskGreeting => {
  const [greetingInfo, setGreetingInfo] = useState<TaskGreeting>(() =>
    getTaskGreetingImage()
  );

  useEffect(() => {
    // Check every minute if time of day or day changed
    const interval = setInterval(() => {
      setGreetingInfo(getTaskGreetingImage());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  return greetingInfo;
};
