
function showLoginForm()
{
    templateBuilder.build('login-form', {}, 'login');
}

function hideModalForm()
{
    templateBuilder.clear('login');
}

function login()
{
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    userService.login(username, password);
    hideModalForm()
}

function showImageDetailForm(product, imageUrl)
{
    const imageDetail = {
        name: product,
        imageUrl: imageUrl
    };

    templateBuilder.build('image-detail',imageDetail,'login')
}

function loadHome()
{
    // the filter controls start fresh on this page, so the saved filters must too
    productService.clearFilters();

    // wait for the page layout, so the products and categories have somewhere to go
    templateBuilder.build('home', {}, 'main', () => {
        productService.search();
        categoryService.getAllCategories(loadCategories);
    });
}

function editProfile()
{
    profileService.loadProfile();
}

function saveProfile()
{
    const firstName = document.getElementById("firstName").value;
    const lastName = document.getElementById("lastName").value;
    const phone = document.getElementById("phone").value;
    const email = document.getElementById("email").value;
    const address = document.getElementById("address").value;
    const city = document.getElementById("city").value;
    const state = document.getElementById("state").value;
    const zip = document.getElementById("zip").value;

    const profile = {
        firstName,
        lastName,
        phone,
        email,
        address,
        city,
        state,
        zip
    };

    profileService.updateProfile(profile);
}

function showCart()
{
    cartService.loadCartPage();
}

function clearCart()
{
    cartService.clearCart();
    cartService.loadCartPage();
}

function setCategory(control)
{
    productService.addCategoryFilter(control.value);

    // update the Genre list first, so a genre this category doesn't have is cleared before searching
    categoryService.getGenres(control.value, genres => {
        if(control.value != document.getElementById("category-select")?.value) return;

        loadGenres(genres);
        productService.search();
    });

}

function setSubcategory(control)
{
    productService.addSubcategoryFilter(control.value);
    productService.search();

}

// ---- price range slider: the left knob is the lowest price, the right knob is the highest ----

const PRICE_LIMIT = 300;
const PRICE_MARK = 25;
const KNOB_SIZE = 16; // pixels, matches the 1rem knob in the CSS

// what is being dragged: "min", "max", "bar", or "either" when both knobs are on the same price
let priceDrag = null;

function getPriceRange()
{
    return {
        min: Number(document.getElementById("min-price").value),
        max: Number(document.getElementById("max-price").value)
    };
}

// moves the knobs, the bar between them, and the prices in the label
function showPriceRange(min, max)
{
    const minControl = document.getElementById("min-price");
    const slider = minControl.parentElement;

    minControl.value = min;
    document.getElementById("max-price").value = max;
    document.getElementById("min-price-display").innerText = min;
    document.getElementById("max-price-display").innerText = max;

    slider.style.setProperty("--from", min / PRICE_LIMIT);
    slider.style.setProperty("--to", max / PRICE_LIMIT);
}

// moves one knob; the knobs can meet, but not pass each other
function moveKnob(knob, price)
{
    const { min, max } = getPriceRange();

    if(knob === "min") showPriceRange(Math.min(Math.max(price, 0), max), max);
    else showPriceRange(min, Math.max(Math.min(price, PRICE_LIMIT), min));
}

// arrow keys move the knob that has focus
function slidePrice(control)
{
    const min = Number(document.getElementById("min-price").value);
    const max = Number(document.getElementById("max-price").value);

    if(control.id === "min-price") showPriceRange(Math.min(min, max), max);
    else showPriceRange(min, Math.max(min, max));
}

function startPriceDrag(event)
{
    if(event.button !== 0) return;

    const slider = event.currentTarget;
    const box = slider.getBoundingClientRect();
    const pixelsPerDollar = (box.width - KNOB_SIZE) / PRICE_LIMIT;
    const price = Math.round((event.clientX - box.left - KNOB_SIZE / 2) / pixelsPerDollar);

    let { min, max } = getPriceRange();
    const nearest = Math.abs(price - min) <= Math.abs(price - max) ? "min" : "max";
    const distance = Math.min(Math.abs(price - min), Math.abs(price - max)) * pixelsPerDollar;
    const onKnob = distance <= KNOB_SIZE / 2;

    let target = nearest;
    if(onKnob && min === max) target = "either";
    else if(!onKnob && price > min && price < max) target = "bar";
    else if(!onKnob)
    {
        // pressed outside the range: bring the closest knob here
        target = price < min ? "min" : "max";
        moveKnob(target, price);
        ({ min, max } = getPriceRange());
    }

    priceDrag = { target, nearest, onKnob, price, min, max, pixelsPerDollar, startX: event.clientX, moved: false };
    slider.setPointerCapture(event.pointerId);
}

function movePriceDrag(event)
{
    if(!priceDrag) return;

    const distance = event.clientX - priceDrag.startX;
    if(!priceDrag.moved && Math.abs(distance) < 4) return; // still a click
    priceDrag.moved = true;

    // both knobs on the same price: the direction decides which one moves
    if(priceDrag.target === "either") priceDrag.target = distance < 0 ? "min" : "max";

    const { target, min, max, pixelsPerDollar } = priceDrag;
    let change = Math.round(distance / pixelsPerDollar);

    if(target === "bar")
    {
        // the whole range moves and keeps its width, stopping at either end
        change = Math.min(Math.max(change, -min), PRICE_LIMIT - max);
        showPriceRange(min + change, max + change);
    }
    else
    {
        moveKnob(target, priceDrag[target] + change);
    }
}

function endPriceDrag(event)
{
    if(!priceDrag) return;

    const { target, nearest, onKnob, price, moved } = priceDrag;
    priceDrag = null;

    // a click (not a drag) moves the closest knob there, landing exactly on a $25 line if it's beside one
    if(!moved && !onKnob && event.type === "pointerup")
    {
        const mark = Math.round(price / PRICE_MARK) * PRICE_MARK;
        moveKnob(target === "bar" ? nearest : target, Math.abs(price - mark) <= 4 ? mark : price);
    }

    if(target === "min" || target === "max")
    {
        document.getElementById(`${target}-price`).focus({ preventScroll: true });
    }

    setPriceRange();
}

// double-clicking the slider goes back to the full range
function resetPriceRange()
{
    showPriceRange(0, PRICE_LIMIT);
    setPriceRange();
}

// applies the chosen range to the product list
function setPriceRange()
{
    const { min, max } = getPriceRange();

    productService.addMinPriceFilter(min);
    productService.addMaxPriceFilter(max !== PRICE_LIMIT ? max : "");
    productService.search();
}

// the Price Range list: "Custom" shows the slider, every other option sets the price for you
function setPriceOption(control)
{
    const option = control.value;

    document.getElementById("custom-price").classList.toggle("hidden", option !== "custom");
    productService.setFreeOnlyFilter(option === "free");
    productService.setSortByPrice(option !== "");

    if(option === "custom")
    {
        setPriceRange();
        return;
    }

    // keep the slider in step, so "Custom" starts from the last option chosen
    const limit = Number(option) || PRICE_LIMIT;
    showPriceRange(0, limit);

    // the store includes the maximum price in its results, so "Under $50" asks for up to $49.99
    productService.clearMinPriceFilter();
    productService.addMaxPriceFilter(Number(option) ? (limit - 0.01).toFixed(2) : "");
    productService.search();
}

// the Sort By and Order lists; Order only matters once something is chosen in Sort By
function setSort()
{
    const sortBy = document.getElementById("sort-select").value;
    const order = document.getElementById("sort-order-select");

    order.disabled = sortBy === "";

    productService.setSort(sortBy, order.value === "descending");
    productService.search();
}

function closeError(control)
{
    setTimeout(() => {
        control.click();
    },3000);
}

document.addEventListener('DOMContentLoaded', () => {

    loadHome();
});
