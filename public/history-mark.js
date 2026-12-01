// Marks every in-site navigation. The shop page reads this marker to tell a visit
// that started inside the site apart from a shared link opened directly, so only
// the direct visit gets the home page placed behind it for the back button.
(function () {
  try {
    var push = history.pushState.bind(history);
    history.pushState = function (state, title, url) {
      var marked = Object.assign({}, state, { tegamiInternal: true });
      return push(marked, title, url);
    };
  } catch (e) {}
})();
