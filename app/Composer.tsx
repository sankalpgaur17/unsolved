import Icon from "./Icon";
// The box for posting a problem from the home page. public/feed.js makes it work.
export default function Composer() {
  return (
    <form className="composer" id="composer" noValidate>
      <span className="fp-pic" id="composer-pic" aria-hidden="true">
        <Icon name="user" />
      </span>
      <div className="growbox title">
        <div className="mirror" aria-hidden="true"></div>
        <textarea
          name="title"
          rows={1}
          maxLength={200}
          placeholder="What’s the problem?"
          aria-label="Problem title"
        />
      </div>
      <div className="growbox">
        <div className="mirror" aria-hidden="true"></div>
        <textarea
          name="body"
          rows={1}
          maxLength={6000}
          placeholder="Who faces it, and when does it happen?"
          aria-label="Problem description"
        />
      </div>
      <div className="composer-foot">
        {/* The select lies over the chip, so the chip is only as wide as the chosen topic. */}
        <span className="chip">
          <Icon name="hash" />
          <span id="composer-topic">Add topic</span>
          <select name="category" aria-label="Topic">
            <option value="">Add topic</option>
          </select>
        </span>
        <label className="chip anon">
          <input type="checkbox" name="anon" />
          <Icon name="eye-off" />
          <span className="lbl">Anonymous</span>
        </label>
        <button
          type="button"
          id="composer-more"
          className="chip"
          title="More options"
          aria-label="More options"
        >
          <Icon name="ellipsis" />
        </button>
        <button className="primary">Post</button>
      </div>
      <div className="error" role="alert"></div>
    </form>
  );
}
