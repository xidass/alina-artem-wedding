const guestForm = document.querySelector(".rsvp-form");
const submitAnswer = guestForm.querySelector(".rsvp-submit");
const answerStatus = guestForm.querySelector(".rsvp-status");
const allergyDetails = guestForm.elements.allergyDetails;
const submissionId = globalThis.crypto?.randomUUID?.();

function updateAllergyField() {
  const hasAllergy = guestForm.elements.allergy.value === "yes";
  allergyDetails.closest("label").hidden = !hasAllergy;
  allergyDetails.disabled = !hasAllergy;
  allergyDetails.required = hasAllergy;
  allergyDetails.setCustomValidity("");
}

updateAllergyField();
guestForm.querySelectorAll('[name="allergy"]').forEach((option) => {
  option.addEventListener("change", updateAllergyField);
});
allergyDetails.addEventListener("input", () => allergyDetails.setCustomValidity(""));

guestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitAnswer.disabled) return;

  const fields = new FormData(guestForm);
  if (!fields.get("drinkText").trim()) {
    answerStatus.textContent = "Напишите, что будете пить.";
    guestForm.elements.drinkText.focus();
    return;
  }
  if (fields.get("allergy") === "yes" && !allergyDetails.value.trim()) {
    allergyDetails.setCustomValidity("Уточните, на что у вас аллергия.");
    allergyDetails.reportValidity();
    return;
  }

  submitAnswer.disabled = true;
  answerStatus.textContent = "Отправляем ответ…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    if (submissionId) fields.set("submissionId", submissionId);
    const response = await fetch(guestForm.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams(fields),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      answerStatus.textContent = result.message || "Не удалось отправить ответ. Попробуйте ещё раз.";
      return;
    }
    guestForm.reset();
    updateAllergyField();
    submitAnswer.textContent = "Ответ отправлен";
    answerStatus.textContent = "Спасибо! Артём и Алина получили ваш ответ.";
    answerStatus.focus({ preventScroll: true });
  } catch {
    answerStatus.textContent = "Сервер анкеты не ответил. Ваши данные остались в форме — попробуйте отправить ещё раз.";
  } finally {
    clearTimeout(timeout);
    if (submitAnswer.textContent !== "Ответ отправлен") submitAnswer.disabled = false;
  }
});
