
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("foodReviewForm");

    const overallScore = document.getElementById("overallScore");

    const formMessage = document.getElementById("formMessage");

    const recentReviews = document.getElementById("recentReviews");

    const characterCount = document.getElementById("characterCount");

    const commentBox = document.getElementById("reviewComment");

    const yearElement = document.getElementById("year");

    const STORAGE_KEY = "railbite_reviews";

    const ratings = {
        foodQuality: 0,
        hygiene: 0,
        packaging: 0,
        vendorService: 0,
        valueForMoney: 0
    };

    const ratingGroups = document.querySelectorAll(".star-rating");

    // CURRENT YEAR
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // SET JOURNEY DATE TO TODAY
    const journeyDate = document.getElementById("journeyDate");

    if (journeyDate) {

        const today = new Date();

        const localDate = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        journeyDate.value = localDate;
        journeyDate.max = localDate;
    }

    // STAR RATING FUNCTION
    ratingGroups.forEach(group => {

        const category = group.dataset.category;

        const stars = group.querySelectorAll("button");

        stars.forEach(star => {

            star.addEventListener("click", () => {

                const selectedValue = Number(star.dataset.value);

                ratings[category] = selectedValue;

                updateStars(group, selectedValue);

                updateOverallRating();

            });

        });

    });

    // UPDATE STAR COLORS
    function updateStars(group, selectedValue) {

        const stars = group.querySelectorAll("button");

        stars.forEach(star => {

            const value = Number(star.dataset.value);

            star.classList.toggle(
                "active",
                value <= selectedValue
            );

            star.setAttribute(
                "aria-pressed",
                String(value === selectedValue)
            );

        });

        const valueElement = group.parentElement.querySelector(".rating-value");

        if (valueElement) {
            valueElement.textContent = selectedValue + "/5";
        }
    }

    // CALCULATE OVERALL RATING
    function updateOverallRating() {

        const values = Object.values(ratings);

        const total = values.reduce((sum, value) => sum + value, 0);

        const average = total / values.length;

        overallScore.textContent = average.toFixed(1);
    }

    // COMMENT CHARACTER COUNTER
    if (commentBox) {

        commentBox.addEventListener("input", () => {

            characterCount.textContent = commentBox.value.length;

        });

    }

    // GET REVIEWS FROM LOCAL STORAGE
    function getReviews() {

        try {

            const savedReviews = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(savedReviews) ? savedReviews : [];

        } catch (error) {

            return [];

        }
    }

    // SAVE REVIEWS
    function saveReviews(reviews) {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(reviews)
            );

            return true;

        } catch (error) {

            return false;

        }
    }

    // DISPLAY RECENT REVIEWS
    function displayRecentReviews() {

        const reviews = getReviews();

        recentReviews.replaceChildren();

        if (reviews.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "empty-reviews";

            emptyMessage.textContent =
                "Your submitted reviews will appear here on this device.";

            recentReviews.appendChild(emptyMessage);

            return;
        }

        reviews.slice(0, 5).forEach(review => {

            const record = document.createElement("article");

            record.className = "review-record";

            const details = document.createElement("div");

            const heading = document.createElement("h3");

            heading.textContent = review.foodItem;

            const description = document.createElement("p");

            description.textContent =
                review.trainNumber +
                " · " +
                review.station +
                " · " +
                review.journeyDate;

            const score = document.createElement("strong");

            score.className = "review-record-score";

            score.textContent = review.overallRating + "/5";

            details.appendChild(heading);

            details.appendChild(description);

            record.appendChild(details);

            record.appendChild(score);

            recentReviews.appendChild(record);

        });

    }

    // FORM MESSAGE
    function showMessage(message, type) {

        formMessage.textContent = message;

        formMessage.className = "form-message " + type;

        formMessage.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }

    // RESET STAR RATINGS
    function resetRatings() {

        Object.keys(ratings).forEach(category => {
            ratings[category] = 0;
        });

        ratingGroups.forEach(group => {

            updateStars(group, 0);

        });

        overallScore.textContent = "0.0";
    }

    // SUBMIT REVIEW
    form.addEventListener("submit", (event) => {

        event.preventDefault();

        formMessage.textContent = "";
        formMessage.className = "form-message";

        // CHECK ALL FIVE RATINGS
        const allRatingsGiven = Object.values(ratings).every(
            value => value >= 1 && value <= 5
        );

        if (!allRatingsGiven) {

            showMessage(
                "Please rate all five categories before submitting your review.",
                "error"
            );

            const firstUnrated = Object.keys(ratings).find(
                key => ratings[key] === 0
            );

            const firstGroup = document.querySelector(
                '.star-rating[data-category="' + firstUnrated + '"]'
            );

            if (firstGroup) {
                firstGroup.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
            }

            return;
        }

        // GET FORM DATA
        const trainNumber = document.getElementById("trainNumber").value.trim();

        const trainName = document.getElementById("trainName").value.trim();

        const date = document.getElementById("journeyDate").value;

        const station = document.getElementById("station").value.trim();

        const foodItem = document.getElementById("foodItem").value.trim();

        const mealType = document.getElementById("mealType").value;

        const vendorName = document.getElementById("vendorName").value.trim();

        const issueType = document.getElementById("issueType").value;

        const comment = commentBox.value.trim();

        // PREVENT FUTURE JOURNEY DATE
        const selectedDate = new Date(date + "T00:00:00");

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        if (selectedDate > today) {

            showMessage(
                "Please select today's date or a past journey date.",
                "error"
            );

            return;
        }

        // CALCULATE OVERALL SCORE
        const total = Object.values(ratings).reduce(
            (sum, value) => sum + value,
            0
        );

        const average = (total / 5).toFixed(1);

        // CREATE REVIEW OBJECT
        const review = {

            id: "RB-" + Date.now(),

            trainNumber: trainNumber,

            trainName: trainName,

            journeyDate: date,

            station: station,

            foodItem: foodItem,

            mealType: mealType,

            vendorName: vendorName,

            ratings: { ...ratings },

            overallRating: average,

            issueType: issueType,

            comment: comment,

            submittedAt: new Date().toISOString()

        };

        // SAVE REVIEW
        const reviews = getReviews();

        reviews.unshift(review);

        const saved = saveReviews(reviews);

        if (!saved) {

            showMessage(
                "Your review could not be saved. Browser storage may be full or unavailable.",
                "error"
            );

            return;
        }

        // SUCCESS
        showMessage(
            "Thank you! Your review has been saved on this device. Review ID: " + review.id,
            "success"
        );

        // RESET FORM
        form.reset();

        journeyDate.value = [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, "0"),
            String(today.getDate()).padStart(2, "0")
        ].join("-");

        characterCount.textContent = "0";

        resetRatings();

        // REFRESH RECENT REVIEWS
        displayRecentReviews();

    });

    // LOAD SAVED REVIEWS WHEN PAGE OPENS
    displayRecentReviews();

});
    