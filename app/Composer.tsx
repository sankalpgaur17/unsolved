// The box for posting a problem from the home page. public/feed.js makes it work.
export default function Composer() {
  return (
    <form className="composer" id="composer" noValidate>
      <span className="fp-pic" id="composer-pic" aria-hidden="true"></span>
      <div className="fp-main">
        <div className="growbox title">
          <div className="mirror" aria-hidden="true"></div>
          <textarea
            name="title"
            rows={1}
            maxLength={200}
            placeholder="What problem are you facing?"
            aria-label="Problem title"
          />
        </div>
        <div className="rest">
          <div className="growbox">
            <div className="mirror" aria-hidden="true"></div>
            <textarea
              name="body"
              rows={1}
              maxLength={6000}
              placeholder="Describe it: what happens, and who does it affect? Add #tags anywhere."
              aria-label="Problem description"
            />
          </div>
          <div className="composer-foot">
            <select name="category" aria-label="Topic">
              <option value="">Topic</option>
            </select>
            <label className="switch">
              <input type="checkbox" name="anon" role="switch" />
              <i aria-hidden="true"></i>
              Post anonymously
            </label>
            <button type="button" id="composer-more" className="fp-link">
              More options
            </button>
            <button className="primary">Post problem</button>
          </div>
          <div className="error" role="alert"></div>
        </div>
      </div>
    </form>
  );
}
