interface Article {
    title: string;
    content: string;
    author: string;
    date: Date;
    readCount: number;
    tags: string[]
}
// Omit<T, K> 删除T中的K属性
// Partial<T> 将T中的所有属性变为可选
// Pick<T, K> 提取T中的K属性
type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

type CreateArticle = Optional<Article, 'readCount' | 'date'>;
const data: CreateArticle = {
    title: 'Vue.js 3.0',
    content: 'Vue.js 3.0 is released',
    author: 'Vue Team',
    tags: ['vue', 'javascript']
}
