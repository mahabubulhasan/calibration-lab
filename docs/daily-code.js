function getDailyCode(date) {
  const dateParts = [
    date.getFullYear() % 100,
    date.getMonth() + 1,
    date.getDate(),
  ];
  const dateNumber = Number(dateParts.map((part) => String(part).padStart(2, "0")).join(""));
  const digits = String(dateNumber * 40).padStart(4, "0").slice(0, 4);
  const hour = String(date.getUTCHours()).padStart(2, "0");
  return digits.slice(0, 2) + hour + digits.slice(2);
}
