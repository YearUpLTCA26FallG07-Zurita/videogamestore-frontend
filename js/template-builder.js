let templateBuilder = {};

class TemplateBuilder
{
    build(templateName, value, target, callback)
    {
        axios.get(`templates/${templateName}.html`)
            .then(response => {
                try
                {
                    const template = response.data;
                    const html = Mustache.render(template, value);
                    document.getElementById(target).innerHTML = html;

                    if(callback) callback();
                }
                catch(e)
                {
                    console.log(e);
                }
            })
    }

    clear(target)
    {
        document.getElementById(target).innerHTML = "";
    }

    append(templateName, value, target, allowRepeats = false)
    {
        axios.get(`templates/${templateName}.html`)
             .then(response => {
                 try
                 {
                     const template = response.data;
                     const html = Mustache.render(template, value);

                     const element = this.createElementFromHTML(html);
                     const parent = document.getElementById(target);

                     // don't repeat a message that is still on the screen, unless it's allowed to
                     const text = element.textContent.trim();
                     if(target == "errors" && !allowRepeats && [...parent.children].some(e => e.textContent.trim() === text)) return;

                     parent.appendChild(element);

                     if(target == "errors")
                     {
                         // errors stay for 5 seconds and confirmations for 3, then fade out
                         // (it may already have been closed with the X)
                         const time = templateName === "error" ? 5000 : 3000;
                         setTimeout(() => element.classList.add("leaving"), time);
                         setTimeout(() => element.remove(), time + 600);
                     }
                 }
                 catch(e)
                 {
                     console.log(e);
                 }
             })
    }

    createElementFromHTML(htmlString)
    {
        const div = document.createElement('div');
        div.innerHTML = htmlString.trim();

        // Change this to div.childNodes to support multiple top-level nodes.
        return div.firstChild;
    }

}

document.addEventListener('DOMContentLoaded', () => {
    templateBuilder = new TemplateBuilder();
});
