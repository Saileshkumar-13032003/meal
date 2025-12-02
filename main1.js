const heightInput = document.getElementById("height");
const weightInput = document.getElementById("weight");
const ageInput = document.getElementById("age");
const genderSelect = document.getElementById("gender");
const activitySelect = document.getElementById("activity");
const generateBtn = document.querySelector(".generate-btn");
const resultsWrap = document.getElementById("results");

const apiKey = "899a0f52df2b402592b7617284ba6c60";

const activityFactors = { Light: 1.375, Moderate: 1.55, Active: 1.725 };

function calculateBMR(weight, height, age, gender) {
  let BMR;
  if (gender === "Female") {
    BMR = 655.1 + 9.563 * weight + 1.85 * height - 4.676 * age;
  } else {
    BMR = 66.47 + 13.75 * weight + 5.003 * height - 6.755 * age;
  }
  return BMR;
}

async function getMeals(BMR) {
  resultsWrap.innerHTML = `<p class="text-center">Loading meal plan...</p>`;
  const url = `https://api.spoonacular.com/mealplanner/generate?timeFrame=day&targetCalories=${BMR}&apiKey=${apiKey}&includeNutrition=true`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API ${res.status}`);
    const data = await res.json();
    renderMeals(data);
  } catch (err) {
    console.error(err);
    resultsWrap.innerHTML = `<p class="text-center text-red-500">Failed to load meal plan</p>`;
  }
}

async function fetchMealDetails(id) {
  const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${apiKey}&includeNutrition=false`;
  const res = await fetch(url);
  return await res.json();
}

async function renderMeals(data) {
  const nutrients = data.nutrients;

  const cards = await Promise.all(
    data.meals.map(async (meal) => {
      const details = await fetchMealDetails(meal.id);
      const ingredientsList = details.extendedIngredients
        .map((i) => `<li>${i.original}</li>`)
        .join("");
      const instructions = details.instructions || "No instructions available.";

      return `
        <div class="recipe-card">
          <img src="${details.image}" alt="${details.title}" class="recipe-img">
          <div class="recipe-body">
            <h3 class="recipe-title">${details.title}</h3>
            <p class="recipe-time">Ready in ${details.readyInMinutes} mins</p>
            <div class="recipe-ingredients">
              <ul>${ingredientsList}</ul>
            </div>
            <button class="recipe-btn" data-id="${details.id}">Get Recipe</button>
            <div class="full-recipe" style="display:none; margin-top:12px;"></div>
          </div>
        </div>
      `;
    })
  );

  resultsWrap.innerHTML = `
    <div class="text-center mb-6">
      <h2>Nutrients</h2>
      <p>Calories: ${nutrients.calories}</p>
      <p>Carbs: ${nutrients.carbohydrates}</p>
      <p>Fat: ${nutrients.fat}</p>
      <p>Protein: ${nutrients.protein}</p>
    </div>
    <div class="grid">
      ${cards.join("")}
    </div>
  `;

  document.querySelectorAll(".recipe-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      const container = e.currentTarget.nextElementSibling;
      if (container.style.display === "block") {
        container.style.display = "none";
        return;
      }
      container.style.display = "block";
      container.innerHTML = `<p>Loading instructions...</p>`;

      try {
        const recipe = await fetchMealDetails(btn.dataset.id);
        const steps =
          recipe.analyzedInstructions[0]?.steps
            .map((s) => `<li>${s.step}</li>`)
            .join("") || "No steps available.";

        container.innerHTML = `
          <h4>Instructions:</h4>
          <ol>${steps}</ol>
        `;
      } catch (err) {
        console.error(err);
        container.innerHTML = `<p>Failed to load recipe instructions.</p>`;
      }
    });
  });
}

generateBtn.addEventListener("click", () => {
  const height = parseFloat(heightInput.value);
  const weight = parseFloat(weightInput.value);
  const age = parseFloat(ageInput.value);
  const gender = genderSelect.value;
  const activity = activitySelect.value;

  if (!height || !weight || !age) {
    alert("Please enter valid height, weight, and age.");
    return;
  }

  let BMR = calculateBMR(weight, height, age, gender);
  BMR *= activityFactors[activity] || 1.375;

  getMeals(BMR);
});
