(function () {
    var searchInput = document.getElementById('searchInput');
    var classCards = document.querySelectorAll('.class-card');
    var noResult = document.getElementById('noResult');
    var todayDateEl = document.getElementById('todayDate');

    var now = new Date();
    var month = now.getMonth() + 1;
    var day = now.getDate();
    todayDateEl.textContent = month + '月' + day + '日';

    function filterCards(keyword) {
        var lower = keyword.toLowerCase();
        var visibleCount = 0;

        classCards.forEach(function (card) {
            var text = card.textContent.toLowerCase();
            var href = card.getAttribute('href').toLowerCase();
            var match = text.indexOf(lower) !== -1 || href.indexOf(lower) !== -1;

            card.style.display = match ? '' : 'none';
            if (match) { visibleCount++; }
        });

        noResult.classList.toggle('visible', visibleCount === 0);
        document.getElementById('totalCount').textContent = visibleCount;
    }

    searchInput.addEventListener('input', function () {
        filterCards(searchInput.value);
    });

    classCards.forEach(function (card) {
        card.addEventListener('click', function (e) {
            var href = card.getAttribute('href');
            if (href) {
                window.open(href, '_blank');
            }
        });
    });

    classCards.forEach(function (card, index) {
        card.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                card.click();
            }
        });
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', card.querySelector('.class-title').textContent);
    });
})();
