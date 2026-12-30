


function loadCategories(categories)
{
    const select = document.getElementById('category-select');

    categories.forEach(c => {
        const option = document.createElement('option');
        option.setAttribute('value', c.categoryId);
        option.innerText = c.name;
        select.appendChild(option);
    })
}

// shows only the given genres in the Genre list, or all of them when genres is null
function loadGenres(genres)
{
    const select = document.getElementById('subcategory-select');
    const selected = select.value;

    // keep the full list from home.html, so it can be restored later
    if(!select.allGenres)
    {
        select.allGenres = [...select.options].map(o => o.value).filter(g => g !== "");
    }

    let visible = select.allGenres;
    if(genres)
    {
        const inCategory = [...new Set(genres)].filter(g => g);
        visible = [
            ...select.allGenres.filter(g => inCategory.includes(g)),
            ...inCategory.filter(g => !select.allGenres.includes(g))
        ];
    }

    select.length = 1; // keep "No preference"
    visible.forEach(g => select.add(new Option(g, g)));

    // keep the chosen genre if it's still in the list, otherwise go back to "No preference"
    select.value = visible.includes(selected) ? selected : "";
    productService.addSubcategoryFilter(select.value);
}

document.addEventListener('DOMContentLoaded', () => {
})
