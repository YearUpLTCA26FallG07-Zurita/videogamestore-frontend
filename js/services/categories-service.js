let categoryService;

class CategoryService {


    getAllCategories(callback)
    {
        const url = `${config.baseUrl}/categories`;

        return axios.get(url)
            .then(response => {
                callback(response.data);
            })
            .catch(error => {

                const data = {
                    error: "Loading categories failed."
                };

                templateBuilder.append("error", data, "errors")
            });
    }

    // calls back with the genres used by a category's products, or null for "every genre"
    getGenres(categoryId, callback)
    {
        if(categoryId == 0)
        {
            callback(null);
            return;
        }

        axios.get(`${config.baseUrl}/categories/${categoryId}/products`)
            .then(response => response.data.map(product => product.subCategory))
            .catch(() => {

                const data = {
                    error: "Loading genres failed."
                };

                templateBuilder.append("error", data, "errors")
                return null;
            })
            .then(callback);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    categoryService = new CategoryService();
});
