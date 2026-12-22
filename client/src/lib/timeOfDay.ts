/** Part of the day and its sky colors, following the clock, for the Home and Login pages. */
export const timeOfDay = (hour = new Date().getHours()) => {
  if (hour < 4 || hour >= 18)
    return {
      time: "malam",
      sky: ["#0b1a45", "#2f4fa3"],
      night: true,
    };
  if (hour < 11)
    return {
      time: "pagi",
      sky: ["#a9d8ff", "#ffeccb"],
      night: false,
    };
  if (hour < 15)
    return {
      time: "siang",
      sky: ["#7cc0fb", "#dff1ff"],
      night: false,
    };
  return {
    time: "sore",
    sky: ["#ffb36b", "#ffe6b8"],
    night: false,
  };
};
