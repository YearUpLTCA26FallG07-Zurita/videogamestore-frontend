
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

function showRegisterForm()
{
    templateBuilder.build('register-form', {}, 'login', () => {
        document.getElementById("register-username").focus();
    });
}

function register()
{
    const username = document.getElementById("register-username").value.trim();
    const password = document.getElementById("register-password").value;
    const confirm = document.getElementById("register-confirm").value;

    // the store doesn't compare the two passwords, so it has to happen here
    if(!username || !password || !confirm) showRegisterError("Please fill in all three boxes.");
    else if(password !== confirm) showRegisterError("The passwords don't match.");
    else
    {
        showRegisterError("");
        document.getElementById("register-button").disabled = true; // no double sign-ups
        userService.register(username, password, confirm);
    }
}

// shows a problem inside the form, so nothing has to be typed again
function showRegisterError(message)
{
    const error = document.getElementById("register-error");
    if(!error) return; // the form was closed

    error.innerText = message;
    document.getElementById("register-button").disabled = false;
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
    const category = control.value;

    productService.addCategoryFilter(category);
    updateSortOptions();

    // update the Genre list first, so a genre this category doesn't have is cleared before searching
    categoryService.getGenres(category, genres => {
        // another category was picked while this one was loading
        if(category !== document.getElementById("category-select")?.value) return;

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
const MARK_PAUSE = 150; // milliseconds a knob rests on a $25 line as it passes
const MARK_REACH = 4; // dollars; closer than this to a line counts as being on it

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

    priceDrag = { target, nearest, onKnob, price, min, max, pixelsPerDollar, startX: event.clientX, moved: false, last: null, pause: null };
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
        dragKnob(Math.min(Math.max(priceDrag[target] + change, 0), PRICE_LIMIT));
    }
}

// moves the dragged knob to a price, resting for a moment on each $25 line it passes
function dragKnob(price)
{
    const drag = priceDrag;
    const last = drag.last ?? drag[drag.target];
    drag.last = price;

    if(drag.pause) return; // resting on a line; finishPause catches up

    const mark = price > last
        ? Math.floor(price / PRICE_MARK) * PRICE_MARK
        : Math.ceil(price / PRICE_MARK) * PRICE_MARK;
    const passed = price > last ? mark > last : mark < last;

    if(!passed)
    {
        moveKnob(drag.target, price);
        return;
    }

    moveKnob(drag.target, mark);
    drag.mark = mark;
    drag.pause = setTimeout(() => finishPause(drag), MARK_PAUSE);
}

// the knob stays on the line if the pointer stopped beside it, otherwise it catches up
function finishPause(drag)
{
    clearTimeout(drag.pause);
    drag.pause = null;

    if(Math.abs(drag.last - drag.mark) > MARK_REACH) moveKnob(drag.target, drag.last);
}

function endPriceDrag(event)
{
    if(!priceDrag) return;
    if(priceDrag.pause) finishPause(priceDrag);

    const { target, nearest, onKnob, price, moved } = priceDrag;
    priceDrag = null;

    // a click (not a drag) moves the closest knob there, landing exactly on a $25 line if it's beside one
    if(!moved && !onKnob && event.type === "pointerup")
    {
        const mark = Math.round(price / PRICE_MARK) * PRICE_MARK;
        moveKnob(target === "bar" ? nearest : target, Math.abs(price - mark) <= MARK_REACH ? mark : price);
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

// the Sort By and Order lists
function setSort()
{
    const sortBy = document.getElementById("sort-select").value;
    const order = document.getElementById("sort-order-select").value;

    productService.setSort(sortBy, order);
    productService.search();
}

// sorting by category only makes sense while every category is showing
function updateSortOptions()
{
    const select = document.getElementById("sort-select");
    const option = select.querySelector("[value=category]");
    const showsAll = document.getElementById("category-select").value === "0";

    if(showsAll && !option)
    {
        select.add(new Option("Category", "category"), select.querySelector("[value=price]"));
    }
    else if(!showsAll && option)
    {
        if(select.value === "category") select.value = "";
        option.remove();

        productService.setSort(select.value, document.getElementById("sort-order-select").value);
    }
}

// the Reset button: puts every filter back to normal and leaves the sorting alone
function resetFilters()
{
    productService.clearFilters();

    document.getElementById("category-select").value = "0";
    document.getElementById("price-select").value = "";
    document.getElementById("custom-price").classList.add("hidden");
    showPriceRange(0, PRICE_LIMIT);

    document.getElementById("subcategory-select").value = "";
    loadGenres(null);

    updateSortOptions();
    setSort();
}

// ---- Jump to Top: the product list scrolls by itself, other pages scroll the whole window ----

function updateJumpButton()
{
    const scrolled = window.scrollY + (document.getElementById("content")?.scrollTop ?? 0);

    document.getElementById("jump-to-top").classList.toggle("hidden", scrolled < 100);
}

function jumpToTop()
{
    document.getElementById("content")?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeError(control)
{
    setTimeout(() => {
        control.click();
    },3000);
}

document.addEventListener('DOMContentLoaded', () => {

    // "true" also catches scrolling inside the product list
    document.addEventListener("scroll", updateJumpButton, true);
    new MutationObserver(updateJumpButton).observe(document.getElementById("main"), { childList: true, subtree: true });

    loadHome();
});
