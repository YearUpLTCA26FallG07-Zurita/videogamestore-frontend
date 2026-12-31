let productService;

class ProductService {

    photos = [];
    sortByPrice = false;
    sortBy = "";
    sortOrder = "";
    searchCount = 0;


    filter = {
        cat: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        subCategory: undefined,
        freeOnly: false,
        queryString: () => {
            let qs = "";
            if(this.filter.cat){ qs = `cat=${this.filter.cat}`; }
            if(this.filter.minPrice && !this.filter.freeOnly)
            {
                const minP = `minPrice=${this.filter.minPrice}`;
                if(qs.length>0) {   qs += `&${minP}`; }
                else { qs = minP; }
            }
            if(this.filter.maxPrice !== undefined || this.filter.freeOnly)
            {
                const maxP = `maxPrice=${this.filter.freeOnly ? 0 : this.filter.maxPrice}`;
                if(qs.length>0) {   qs += `&${maxP}`; }
                else { qs = maxP; }
            }
            if(this.filter.subCategory)
            {
                const sub = `subCategory=${this.filter.subCategory}`;
                if(qs.length>0) {   qs += `&${sub}`; }
                else { qs = sub; }
            }

            return qs.length > 0 ? `?${qs}` : "";
        }
    }

    constructor() {

        //load list of photos into memory
        axios.get("./images/products/photos.json")
            .then(response => {
                this.photos = response.data;
            });
    }

    hasPhoto(photo){
        return this.photos.filter(p => p == photo).length > 0;
    }

    addCategoryFilter(cat)
    {
        if(cat == 0) this.clearCategoryFilter();
        else this.filter.cat = cat;
    }
    addMinPriceFilter(price)
    {
        if(price == 0 || price == "") this.clearMinPriceFilter();
        else this.filter.minPrice = price;
    }
    addMaxPriceFilter(price)
    {
        // 0 is a real maximum: it shows only free products
        if(price === "") this.clearMaxPriceFilter();
        else this.filter.maxPrice = price;
    }
    addSubcategoryFilter(subCategory)
    {
        if(subCategory == "") this.clearSubcategoryFilter();
        else this.filter.subCategory = subCategory;
    }

    setFreeOnlyFilter(freeOnly)
    {
        this.filter.freeOnly = freeOnly;
    }

    clearCategoryFilter()
    {
        this.filter.cat = undefined;
    }
    clearMinPriceFilter()
    {
        this.filter.minPrice = undefined;
    }
    clearMaxPriceFilter()
    {
        this.filter.maxPrice = undefined;
    }
    clearSubcategoryFilter()
    {
        this.filter.subCategory = undefined;
    }

    // the shopper's choices, "" for no preference
    // sortBy: "name", "category" or "price"; order: "ascending" or "descending"
    setSort(sortBy, order)
    {
        this.sortBy = sortBy;
        this.sortOrder = order;
    }

    sortProducts(products)
    {
        // with no preference in Sort By, choosing an order or a price range sorts by price
        const sortBy = this.sortBy || (this.sortOrder || this.sortByPrice ? "price" : "");

        // with no preference in Order, a price range puts the most expensive first
        const descending = this.sortOrder ? this.sortOrder === "descending" : !this.sortBy;

        if(!sortBy) return;

        // products only have a category id, so the names come from the Category list
        const categoryNames = {};
        document.querySelectorAll("#category-select option").forEach(o => categoryNames[o.value] = o.text);

        const compareNames = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
        const compare = {
            name: compareNames,
            category: (a, b) => (categoryNames[a.categoryId] ?? "").localeCompare(categoryNames[b.categoryId] ?? ""),
            price: (a, b) => a.price - b.price
        }[sortBy];

        // products that tie are listed by name
        products.sort((a, b) => (descending ? compare(b, a) : compare(a, b)) || compareNames(a, b));
    }

    // used when a price range is chosen and Sort By has no preference
    setSortByPrice(sortByPrice)
    {
        this.sortByPrice = sortByPrice;
    }

    clearFilters()
    {
        this.clearCategoryFilter();
        this.clearMinPriceFilter();
        this.clearMaxPriceFilter();
        this.clearSubcategoryFilter();
        this.setFreeOnlyFilter(false);
        this.setSortByPrice(false);
        this.setSort("", "");
    }

    search()
    {
        const url = `${config.baseUrl}/products${this.filter.queryString()}`;

        const searchNumber = ++this.searchCount;

        axios.get(url)
             .then(response => {
                 // a newer search has started, so this answer is out of date
                 if(searchNumber !== this.searchCount) return;

                 let data = {};
                 data.products = response.data;

                 this.sortProducts(data.products);

                 data.products.forEach(product => {
                     if(!this.hasPhoto(product.imageUrl))
                     {
                         product.imageUrl = "no-image.jpg";
                     }
                 })

                 templateBuilder.build('product', data, 'content', this.enableButtons);

             })
            .catch(error => {

                const data = {
                    error: "Searching products failed."
                };

                templateBuilder.append("error", data, "errors")
            });
    }

    enableButtons()
    {
        const buttons = [...document.querySelectorAll(".add-button")];

        if(userService.isLoggedIn())
        {
            buttons.forEach(button => {
                button.classList.remove("invisible")
            });
        }
        else
        {
            buttons.forEach(button => {
                button.classList.add("invisible")
            });
        }
    }

}





document.addEventListener('DOMContentLoaded', () => {
    productService = new ProductService();

});
