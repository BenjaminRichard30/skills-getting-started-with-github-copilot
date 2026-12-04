document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityCards = new Map();

  function renderParticipants(name, details, participantsList, activityCard) {
    participantsList.replaceChildren();

    if (details.participants.length > 0) {
      details.participants.forEach((email) => {
        const participant = document.createElement("li");
        participant.className = "participant-item";

        const participantEmail = document.createElement("span");
        participantEmail.className = "participant-email";
        participantEmail.textContent = email;
        participant.appendChild(participantEmail);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-participant-button";
        removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
        removeButton.title = "Unregister participant";
        removeButton.innerHTML = `
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
          </svg>
        `;
        removeButton.addEventListener("click", async () => {
          removeButton.disabled = true;

          try {
            const response = await fetch(
              `/activities/${encodeURIComponent(name)}/participants?email=${encodeURIComponent(email)}`,
              { method: "DELETE" }
            );
            const result = await response.json();

            if (!response.ok) {
              throw new Error(result.detail || "Failed to unregister participant.");
            }

            details.participants = details.participants.filter(
              (participantEmail) => participantEmail !== email
            );
            renderParticipants(name, details, participantsList, activityCard);
          } catch (error) {
            removeButton.disabled = false;
            messageDiv.textContent = error.message || "Failed to unregister participant.";
            messageDiv.className = "error";
            messageDiv.classList.remove("hidden");
            console.error("Error unregistering participant:", error);
          }
        });
        participant.appendChild(removeButton);
        participantsList.appendChild(participant);
      });
    } else {
      const emptyMessage = document.createElement("li");
      emptyMessage.className = "no-participants";
      emptyMessage.textContent = "No participants yet";
      participantsList.appendChild(emptyMessage);
    }

    const spotsLeft = details.max_participants - details.participants.length;
    activityCard.querySelector(".availability").innerHTML =
      `<strong>Availability:</strong> ${spotsLeft} spots left`;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="availability"></p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participants-list";

        participantsSection.appendChild(participantsList);
        activityCard.appendChild(participantsSection);
        renderParticipants(name, details, participantsList, activityCard);
        activitiesList.appendChild(activityCard);
        activityCards.set(name, { details, activityCard, participantsList });

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();

        const card = activityCards.get(activity);
        if (card) {
          card.details.participants.push(email);
          renderParticipants(activity, card.details, card.participantsList, card.activityCard);
        }
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
