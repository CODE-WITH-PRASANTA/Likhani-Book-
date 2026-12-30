import React, { useState } from 'react'
import ArticleDetailsBreadrumb from '../../Components/ArticleDetailsBreadrumb/ArticleDetailsBreadrumb'
import ArticleDetailsMain from '../../Components/ArticleDetailsMain/ArticleDetailsMain'

const ArticleDetails = () => {
  const [articleTitle, setArticleTitle] = useState('')

  return (
    <div>
      <ArticleDetailsBreadrumb title={articleTitle} />
      <ArticleDetailsMain onArticleLoaded={(art) => setArticleTitle(art?.title || '')} />
    </div>
  )
}

export default ArticleDetails
