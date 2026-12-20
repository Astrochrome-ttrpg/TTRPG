(() => {
    let loading;

    window.loadYouTubePlayerAPI = () => {
        if (window.YT?.Player) return Promise.resolve(window.YT);
        if (loading) return loading;

        loading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            const fail = () => {
                clearTimeout(timeout);
                script.remove();
                loading = undefined;
                reject(new Error("YouTube could not load."));
            };
            const timeout = setTimeout(fail, 15000);
            window.onYouTubeIframeAPIReady = () => {
                clearTimeout(timeout);
                resolve(window.YT);
            };
            script.src = "https://www.youtube.com/iframe_api";
            script.async = true;
            script.addEventListener("error", fail, { once: true });
            document.head.append(script);
        });
        return loading;
    };
})();
