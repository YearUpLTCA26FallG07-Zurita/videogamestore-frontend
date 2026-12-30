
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

// runs on every $1 step while a price slider is moving
function slidePrice(control)
{
    const min = document.getElementById("min-price");
    const max = document.getElementById("max-price");

    // the two sliders can meet, but not cross
    if(Number(min.value) > Number(max.value))
    {
        control.value = control === min ? max.value : min.value;
    }

    document.getElementById(`${control.id}-display`).innerText = control.value;
}

// remembers where a press on a price slider began, to tell a click from a drag
const sliderClick = { startX: 0, startValue: 0, clicked: false };

function startSliderClick(event)
{
    sliderClick.startX = event.clientX;
    sliderClick.startValue = event.target.value;
    sliderClick.clicked = false;
}

function endSliderClick(event)
{
    sliderClick.clicked = Math.abs(event.clientX - sliderClick.startX) < 4;
}

// clicking on or right beside a $25 line lands exactly on it; dragging still stops on any dollar
function snapToMark(control)
{
    const mark = Math.round(control.value / 25) * 25;

    if(sliderClick.clicked && control.value != sliderClick.startValue && Math.abs(control.value - mark) <= 4)
    {
        control.value = mark;
        slidePrice(control);
    }

    sliderClick.clicked = false;
}

function setMinPrice(control)
{
    // const slider = document.getElementById("min-price");
    const label = document.getElementById("min-price-display")
    label.innerText = control.value;

    const value = control.value != 0 ? control.value : "";
    productService.addMinPriceFilter(value)
    productService.search();

}

function setMaxPrice(control)
{
    // const slider = document.getElementById("min-price");
    const label = document.getElementById("max-price-display")
    label.innerText = control.value;

    const value = control.value != 300 ? control.value : "";
    productService.addMaxPriceFilter(value)
    productService.search();

}

function setFreeOnly(control)
{
    // the price sliders don't apply while only free games are showing
    document.getElementById("min-price").disabled = control.checked;
    document.getElementById("max-price").disabled = control.checked;

    productService.setFreeOnlyFilter(control.checked);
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
