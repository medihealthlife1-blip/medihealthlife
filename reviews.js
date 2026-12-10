// MediHealth customer reviews: reads only reviews marked approved == true.
// Customer reviews submitted by the Android app are loaded from Firestore.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
  getFirestore,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  startAfter
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDf9KrSWQdnv5huGs2-MyOlmnhBbsuewVk",
  authDomain: "medihealth-86191.firebaseapp.com",
  projectId: "medihealth-86191",
  storageBucket: "medihealth-86191.firebasestorage.app",
  messagingSenderId: "501110110293",
  appId: "1:501110110293:web:f74e0c3c5aaeb87eea7cdc"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const reviewsCollection = collection(db, "reviews");
const reviewsGrid = document.getElementById("testimonialGrid");
const reviewsStatus = document.getElementById("reviewsStatus");
const loadMoreButton = document.getElementById("loadMoreReviews");

const PAGE_SIZE = 10;
let lastVisibleReview = null;
let isLoading = false;
let hasMoreReviews = true;

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined && text !== null) element.textContent = String(text);
  return element;
}

function formatReviewDate(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== "function") return "";
  return timestamp.toDate().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function createReviewCard(review) {
  const card = makeElement("article", "testimonial-card");
  const rating = Number.isInteger(review.rating)
    ? Math.max(0, Math.min(5, review.rating))
    : 5;

  const stars = makeElement("div", "stars", "★".repeat(rating) + "☆".repeat(5 - rating));
  stars.setAttribute("aria-label", `${rating} out of 5 stars`);

  const reviewText = makeElement("p", "review-text", review.review || "");
  const customerName = makeElement(
    "h4",
    "",
    (typeof review.name === "string" && review.name.trim())
      ? review.name.trim()
      : "MediHealth Customer"
  );

  const dateText = formatReviewDate(review.createdAt);
  const date = makeElement("span", "review-date", dateText);

  card.append(stars, reviewText, customerName);
  if (dateText) card.append(date);
  return card;
}

async function loadReviews() {
  if (isLoading || !hasMoreReviews) return;

  isLoading = true;
  loadMoreButton.disabled = true;
  loadMoreButton.textContent = "Loading...";

  if (!lastVisibleReview) {
    reviewsStatus.textContent = "Loading customer reviews...";
  }

  try {
    const constraints = [
      where("approved", "==", true),
      orderBy("createdAt", "desc"),
      limit(PAGE_SIZE)
    ];

    if (lastVisibleReview) {
      constraints.splice(2, 0, startAfter(lastVisibleReview));
    }

    const snapshot = await getDocs(query(reviewsCollection, ...constraints));

    if (snapshot.empty && !lastVisibleReview) {
      reviewsStatus.textContent = "No customer reviews yet. Be the first to share your experience through the MediHealth app.";
      hasMoreReviews = false;
      loadMoreButton.hidden = true;
      return;
    }

    snapshot.forEach((reviewDoc) => {
      reviewsGrid.appendChild(createReviewCard(reviewDoc.data()));
    });

    lastVisibleReview = snapshot.docs[snapshot.docs.length - 1];
    hasMoreReviews = snapshot.size === PAGE_SIZE;

    const shownCount = reviewsGrid.children.length;
    reviewsStatus.textContent = `Showing ${shownCount} customer review${shownCount === 1 ? "" : "s"}.`;
    loadMoreButton.hidden = !hasMoreReviews;
  } catch (error) {
    console.error("MediHealth reviews could not be loaded:", error);
    reviewsStatus.textContent =
      "Customer reviews are temporarily unavailable. Please refresh the page and try again.";
    loadMoreButton.hidden = true;
  } finally {
    isLoading = false;
    loadMoreButton.disabled = false;
    loadMoreButton.textContent = "Load More Reviews";
  }
}

loadMoreButton.addEventListener("click", loadReviews);
loadReviews();
